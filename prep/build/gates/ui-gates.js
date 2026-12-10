'use strict';
// One gate per page defect the learner has reported, so the same CLASS of defect fails
// the build rather than reaching them again. The rule behind each is in build/UI-RULES.md
// and the correction it came from is in CORRECTIONS.md at the folder root.

const fs = require('fs');
const path = require('path');
const H = require('./htmlparse');
const src = require('../src');

const ok = problems => ({ ok: !problems.length, problems });
const CSS = fs.readFileSync(path.resolve(__dirname, '..', 'style.css'), 'utf8');

// ---- U1. every drawing holds in the dark theme ----------------------------------
// A colour that is not a theme token is a colour that will be wrong in one of the two
// themes. Text with no fill renders black on a dark ground; that is the defect that
// was reported, and this is its whole class.
function figuresTheme(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const fig of H.byClass(root, 'fig')) {
    const svgs = H.byTag(fig, 'svg');
    if (!svgs.length) continue;
    for (const svg of svgs) {
      for (const el of H.find(svg, n => n.tag === 'text' || n.tag === 'tspan')) {
        const own = el.attrs.fill || '';
        const style = el.attrs.style || '';
        const inherited = H.closest(el.parent, e =>
          (e.attrs && e.attrs.fill) || (e.attrs && /fill:/.test(e.attrs.style || '')));
        if (!own && !/fill:/.test(style) && !inherited) {
          problems.push(`${page.id}: a drawing has text with no fill, so it will be `
            + `black on the dark ground — "${H.text(el).slice(0, 40)}"`);
        }
      }
      const hex = (JSON.stringify(svg.attrs) + H.find(svg, () => true)
        .map(n => JSON.stringify(n.attrs)).join('')).match(/#[0-9a-fA-F]{3,8}/g);
      if (hex) {
        problems.push(`${page.id}: a drawing hard-codes the colours `
          + `${[...new Set(hex)].join(', ')} instead of using the theme's own`);
      }
      // A colour can reach a drawing through a class in the stylesheet as easily as
      // through an attribute, and it is just as fixed in one theme either way.
      const styled = new Set(H.find(svg, n => n.attrs && n.attrs.class)
        .flatMap(n => n.attrs.class.split(/\s+/)).filter(Boolean));
      for (const cls of styled) {
        const rules = CSS.match(new RegExp('[^{}]*\\.' + cls
          + '\\b[^{}]*\\{[^}]*\\}', 'g')) || [];
        for (const rule of rules) {
          const bad = rule.match(/#[0-9a-fA-F]{3,8}/g);
          if (bad) {
            problems.push(`${page.id}: a drawing takes its colour from ".${cls}", `
              + `which fixes ${[...new Set(bad)].join(', ')} in the stylesheet `
              + `instead of using the theme's own`);
          }
        }
      }
    }
  }
  return ok(problems);
}

// ---- U2. nothing can widen the page or fall out of the window -------------------
function cssLayout() {
  const problems = [];
  const bare = [];
  const re = /grid-template-columns:\s*([^;}]+)/g;
  let m;
  while ((m = re.exec(CSS))) {
    const tracks = m[1];
    // "fr" was the only word this looked for, so a row of auto tracks walked past it
    // and grows to its content just the same. What actually matters is whether ANY
    // track is allowed to shrink: if none is, the row is as wide as its content and
    // the page goes with it. A content-sized track beside a shrinkable one is fine,
    // which is why naming auto on its own was wrong and flagged the real stylesheet.
    const list = tracks.replace(/minmax\([^)]*\)/g, 'M').split(/[\s,]+/)
      .filter(Boolean);
    const shrinkable = t => t === 'M' || /^[0-9.]+(px|rem|em|%|ch|vw)$/.test(t)
      || /^0$/.test(t);
    const grows = t => /fr$/.test(t) || /^(auto|max-content|fit-content.*)$/.test(t);
    if (list.length && list.some(grows) && !list.some(shrinkable)) {
      bare.push(tracks.trim());
    }
  }
  for (const t of bare) {
    problems.push(`the stylesheet has a grid track "${t}" that can grow to its `
      + `content's width; use minmax(0, Nfr)`);
  }
  const sticky = CSS.match(/[^}]*position:\s*sticky[^}]*\}/g) || [];
  for (const block of sticky) {
    if (!/max-height|min-height/.test(block)) {
      problems.push(`a sticky block has no height cap, so its lower part can fall out `
        + `of the window: ${block.trim().slice(0, 70)}`);
    }
  }
  if (!/body\.rail-off \.page/.test(CSS)) {
    problems.push(`with the unit list collapsed the column is not re-centred`);
  }
  if (!/\.steps li[^}]*grid/.test(CSS)) {
    problems.push(`stepped lists are not laid out as a grid, so their numbering will `
      + `not line up`);
  }
  return ok(problems);
}

// ---- U3. code beside its notes fits its column ----------------------------------
const MAX_COLUMNS = 84;
function codeWidth(page) {
  const problems = [];
  const root = H.parse(page.html);
  const seen = new Set();
  // EVERY file the page shows, not only the ones shown whole. A long line in the
  // broken-beside-fixed view scrolls exactly as badly, and reading only .filebench
  // missed it.
  const shown = [
    ...H.byClass(root, 'filebench').map(b =>
      [b.attrs['data-stage'], b.attrs['data-file']]),
    ...H.byClass(root, 'diff').flatMap(b => [
      [b.attrs['data-broken-stage'], b.attrs['data-broken']],
      [b.attrs['data-fixed-stage'], b.attrs['data-fixed']]]),
    ...H.byClass(root, 'completion').map(b =>
      [b.attrs['data-stage'], b.attrs['data-file']]),
  ].filter(([stage, file]) => stage && file);
  for (const [stage, file] of shown) {
    const key = stage + '/' + file;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!src.exists(stage, file)) {
      problems.push(`${page.id}: ${stage}/${file} is shown but is not on disk`);
      continue;
    }
    const text = src.readSource(stage, file);
    text.split('\n').forEach((line, i) => {
      if (line.length > MAX_COLUMNS) {
        problems.push(`${page.id}: ${file} line ${i + 1} is ${line.length} columns, `
          + `over the ${MAX_COLUMNS} a page column can hold`);
      }
    });
  }

  // A side-by-side diff reads in a column half the width, so only the SLICE each side
  // shows has to fit the narrower one. The whole file is not held to this — it is read
  // in the wide column everywhere else.
  const fits = codeFits().columns;
  for (const b of H.byClass(root, 'diff')) {
    // A stacked diff (dsl.js stacks any pair wider than a half column) reads at full width.
    const limit = H.hasClass(b, 'stacked') ? MAX_COLUMNS : fits.diff;
    for (const side of ['broken', 'fixed']) {
      const stage = b.attrs[`data-${side}-stage`];
      const file = b.attrs[`data-${side}`];
      const from = +b.attrs[`data-${side}-from`];
      const to = +b.attrs[`data-${side}-to`];
      if (!stage || !file || !from || !src.exists(stage, file)) continue;
      const lines = src.readSource(stage, file).split('\n');
      for (let no = from; no <= to; no++) {
        const line = lines[no - 1] || '';
        if (line.length > limit) {
          problems.push(`${page.id}: ${file} line ${no} is ${line.length} columns and `
            + `is shown in a diff, where the column holds ${limit} — it will scroll `
            + `sideways there even though it fits everywhere else`);
        }
      }
    }
  }
  for (const pre of H.find(root, n => n.tag === 'pre' && H.hasClass(n, 'run'))) {
    const text = H.text(pre);
    text.split('\n').forEach((line, i) => {
      if (line.length > 96) {
        problems.push(`${page.id}: a line of run output is ${line.length} columns wide`);
      }
      void i;
    });
  }
  return ok(problems);
}

// ---- U4. the page works without its script, and with motion turned down ---------
function graceful(page) {
  const problems = [];
  if (!/@media \(prefers-reduced-motion/.test(CSS)) {
    problems.push(`nothing responds to a reader who has asked for less motion`);
  }
  // Mentioning the rule is not answering it. Any motion declared OUTSIDE a
  // reduced-motion guard plays for a reader who asked for none.
  // Balance the braces rather than guessing where the block ends: this stylesheet
  // puts a whole rule on one line, so looking for a newline before the closing brace
  // found nothing and every guarded rule read as unguarded.
  const guarded = [];
  for (let i = CSS.indexOf('@media (prefers-reduced-motion'); i >= 0;
    i = CSS.indexOf('@media (prefers-reduced-motion', i + 1)) {
    const open = CSS.indexOf('{', i);
    if (open < 0) break;
    let depth = 0, end = open;
    for (; end < CSS.length; end++) {
      if (CSS[end] === '{') depth++;
      else if (CSS[end] === '}' && --depth === 0) break;
    }
    guarded.push(CSS.slice(i, end + 1));
  }
  let outside = CSS;
  for (const block of guarded) outside = outside.split(block).join('');
  const loose = outside.match(/(transition|animation)\s*:\s*(?!none|0s|0ms|initial)[^;}]+/g)
    || [];
  if (loose.length) {
    problems.push(`${loose.length} motion rule(s) sit outside any reduced-motion guard, `
      + `so they play for a reader who asked for none: "${loose[0].trim().slice(0, 60)}"`);
  }
  if (!/@media \(prefers-color-scheme: dark\)/.test(CSS)) {
    problems.push(`the page does not follow the reader's own light or dark setting`);
  }
  if (!/:root\[data-theme="dark"\]/.test(CSS)) {
    problems.push(`the theme control has nothing to switch to`);
  }
  const root = H.parse(page.html);
  for (const img of H.find(root, n => n.tag === 'svg')) {
    if (img.attrs['aria-hidden'] === 'true') continue;
    if (!img.attrs['aria-label'] && !img.attrs.role) {
      problems.push(`${page.id}: a drawing has no description for a reader who cannot `
        + `see it`);
    }
  }
  return ok(problems);
}

module.exports = {
  perPage: { figuresTheme, codeWidth, graceful },
  once: { cssLayout },
  MAX_COLUMNS,
};

// ---- U5. the column is wide enough for the code it holds ------------------------
// This gate exists because its absence cost the learner a Stop. `codeWidth` above
// checks that source lines are at or under 84 columns — one side of an inequality.
// Nothing checked the OTHER side: that the column those lines land in is wide enough
// to hold 84 columns. A stylesheet rebuilt from a stale copy made the column 636px
// when it needed 708px, every gate passed, and the code scrolled sideways.
//
// So this computes the column from the stylesheet and compares the two. It needs no
// browser: the numbers are all in the CSS.
function codeFits(css) {
  const CSS2 = css || CSS;
  const problems = [];
  const px = (v, base) => /rem$/.test(v) ? parseFloat(v) * 16
    : /em$/.test(v) ? parseFloat(v) * base
      : parseFloat(v);

  const bench = CSS2.match(/--bench:\s*([\d.]+)px/);
  const row = CSS2.match(/\.bench-row\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*([\d.]+)fr\)\s*minmax\(0,\s*([\d.]+)fr\)[^}]*\}/);
  const gap = CSS2.match(/\.bench-row\s*\{[^}]*gap:\s*0\s+([\d.]+rem)/);
  const pre = CSS2.match(/^pre\.code\s*\{[^}]*font-size:\s*([\d.]+rem)/m);
  const pad = CSS2.match(/^pre\.code\s*\{[^}]*padding:\s*([\d.]+rem)\s+([\d.]+rem)/m);
  const ln = CSS2.match(/^\.ln\s*\{[^}]*width:\s*([\d.]+em)[^}]*padding-right:\s*([\d.]+em)[^}]*font-size:\s*([\d.]+em)/m);

  if (!bench || !row || !pre || !ln) {
    return ok(['cannot work out how wide the code column is from the stylesheet — '
      + 'the rules this reads have been renamed, so nothing is checking that the code '
      + 'fits']);
  }

  const benchPx = +bench[1];
  const gapPx = gap ? px(gap[1]) : 0;
  const share = +row[1] / (+row[1] + +row[2]);
  const columnPx = (benchPx - gapPx) * share;

  const fontPx = px(pre[1]);
  // A later rule wins. Reading only the first pre.code block meant padding added
  // anywhere below it was invisible to the arithmetic, and the column "held" a line
  // it could not show.
  let padL = pad ? px(pad[1] !== undefined ? pad[1] : pad[2]) : 0;
  let padR = pad ? px(pad[2]) : 0;
  const blocks = CSS2.match(/pre\.code\s*\{[^}]*\}/g) || [];
  for (const blk of blocks) {
    const sh = /padding:\s*([^;}]+)/.exec(blk);
    if (sh) {
      const parts = sh[1].trim().split(/\s+/);
      if (parts.length === 1) { padL = padR = px(parts[0]); }
      else { padL = px(parts[parts.length === 4 ? 3 : 1]); padR = px(parts[1]); }
    }
    const pl = /padding-left:\s*([^;}]+)/.exec(blk);
    if (pl) padL = px(pl[1].trim());
    const pr = /padding-right:\s*([^;}]+)/.exec(blk);
    if (pr) padR = px(pr[1].trim());
  }
  const rightPad = padR + Math.max(0, padL - (pad ? px(pad[1] !== undefined
    ? pad[1] : pad[2]) : 0));
  const lnFontPx = px(ln[3], fontPx);
  const gutterPx = px(ln[1], lnFontPx) + px(ln[2], lnFontPx);
  const border = 2;
  const availablePx = columnPx - rightPad - gutterPx - border;

  // IBM Plex Mono, like most monospace faces, advances 0.6em per character
  const charPx = fontPx * 0.6;
  const fits = Math.floor(availablePx / charPx);

  // The same arithmetic for a side-by-side diff: it spans the whole of main, each
  // side gets half of it minus the gap, and the type is smaller there.
  const diffFont = px((CSS2.match(/\.diff pre\.code\s*\{[^}]*font-size:\s*([\d.]+rem)/)
    || [null, pre[1]])[1]);
  const diffCol = (benchPx - gapPx) / 2;
  const diffGutter = px(ln[1], px(ln[3], diffFont)) + px(ln[2], px(ln[3], diffFont));
  const diffFits = Math.floor((diffCol - rightPad - diffGutter - border)
    / (diffFont * 0.6));

  if (fits < MAX_COLUMNS) {
    problems.push(`the code column holds ${fits} characters but source lines are `
      + `allowed to be ${MAX_COLUMNS}, so code will scroll sideways. The column is `
      + `${Math.round(columnPx)}px of a ${benchPx}px bench at ${fontPx}px type; it `
      + `needs about ${Math.ceil(MAX_COLUMNS * charPx + gutterPx + rightPad + border)}px, `
      + `or the line limit has to come down to ${fits}.`);
  }
  const out = ok(problems);
  out.columns = { bench: fits, diff: diffFits };
  return out;
}
module.exports.once.codeFits = codeFits;
