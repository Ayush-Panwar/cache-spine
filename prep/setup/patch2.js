// setup/patch2.js: the spine's changes to the copied gates.js (run once at setup, 2026-10-02).
// (build.js's title and dsl.js's c3 helper were patched by the first, heredoc-written copy of this
// file before it stopped; a heredoc halves backslashes here, so this copy is written as a file.)
const fs = require('fs');
const F = 'build/gates/gates.js';
let s = fs.readFileSync(F, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 50)); s = s.split(a).join(b); };

// capability ids are K01.. here, because C01.. are the learner's variant cards
rep('  /\\b[FVC]\\d{2}\\b/,                 // failure, value and capability ids',
    '  /\\b[FVK]\\d{2}\\b/,                 // failure, value and capability ids (C01.. are the cards)');
rep('  /\\bcovers?:\\s*[FVC]\\d/,', '  /\\bcovers?:\\s*[FVK]\\d/,');

const CHECK = String.raw`// ---------------------------------------------------------------- cache3 links
// Every reference to the earlier prep is a relative link that opens its page.
//   1. the link resolves to a file that exists on disk
//   2. its #fragment is an id present in that file
//   3. a visible mention of a cache3 unit or stage sits inside such a link
//   4. no link into cache3 is absolute
const C3_ROOT = path.resolve(ROOT, '..', '..', 'cache3', 'prep');
function cache3Links(page) {
  const problems = [];
  const root = H.parse(page.html);
  for (const a of H.byTag(root, 'a')) {
    const href = a.attrs.href || '';
    if (!/cache3/.test(href)) continue;
    if (/^(?:[a-z]+:|\/)/i.test(href)) {
      problems.push(page.id + ': a link into cache3 is absolute (' + href + '); write it with c3()');
      continue;
    }
    const m = href.match(/^\.\.\/\.\.\/cache3\/prep\/([^#]+)(?:#(.+))?$/);
    if (!m) {
      problems.push(page.id + ': a link into cache3 has an unexpected form (' + href + ')');
      continue;
    }
    const file = path.join(C3_ROOT, m[1]);
    if (!fs.existsSync(file)) {
      problems.push(page.id + ': ' + href + ' — no such file in cache3');
      continue;
    }
    if (m[2] && !fs.readFileSync(file, 'utf8').includes(' id="' + m[2] + '"')) {
      problems.push(page.id + ': ' + href + ' — cache3\'s ' + m[1]
        + ' has no element with id "' + m[2] + '"');
    }
  }
  const SKIP_TAG = new Set(['script', 'style', 'title', 'code', 'pre']);
  for (const n of H.walk(root)) {
    if (H.isEl(n) || n.raw) continue;
    if (H.closest(n, e => SKIP_TAG.has(e.tag))) continue;
    if (H.closest(n, e => e.tag === 'a' && /cache3/.test(e.attrs.href || ''))) continue;
    const t = n.text || '';
    if (/\bcache3\b/i.test(t) || /\bstage-(?:2[0-9]|3[0-7])-[a-z0-9]+\b/.test(t)) {
      problems.push(page.id + ': the earlier prep is named in plain words, not as a link — "'
        + t.trim().slice(0, 80) + '"');
    }
  }
  return ok(problems);
}

`;
rep('module.exports = {\n  perPage: {', CHECK + 'module.exports = {\n  perPage: {\n    cache3Links,');
fs.writeFileSync(F, s);
console.log('patched gates.js');
