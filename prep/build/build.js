'use strict';
// Builds every page from the lesson files.   node build.js
//
// Output: prep/index.html, prep/<unit>.html, prep/terms.html.
// Fonts are files in build/fonts/ and are embedded as data URIs, so a page opened from
// disk with no network is exactly the page.

const fs = require('fs');
const path = require('path');
const dsl = require('./dsl');
const units = require('./units');
const termScan = require('./gates/termscan');
const { esc } = dsl;

const B = __dirname;
const OUT = path.resolve(B, '..');
const PLAN = path.join(OUT, 'plan');
const css = fs.readFileSync(path.join(B, 'style.css'), 'utf8');
const js = fs.readFileSync(path.join(B, 'client.js'), 'utf8');

function fontFaces() {
  const dir = path.join(B, 'fonts');
  const faces = [
    ['IBM Plex Sans', 400, 'normal', 'ibm-plex-sans-latin-400-normal'],
    ['IBM Plex Sans', 400, 'italic', 'ibm-plex-sans-latin-400-italic'],
    ['IBM Plex Sans', 600, 'normal', 'ibm-plex-sans-latin-600-normal'],
    ['IBM Plex Sans Condensed', 600, 'normal', 'ibm-plex-sans-condensed-latin-600-normal'],
    ['IBM Plex Sans Condensed', 700, 'normal', 'ibm-plex-sans-condensed-latin-700-normal'],
    ['IBM Plex Mono', 400, 'normal', 'ibm-plex-mono-latin-400-normal'],
    ['IBM Plex Mono', 400, 'italic', 'ibm-plex-mono-latin-400-italic'],
    ['IBM Plex Mono', 600, 'normal', 'ibm-plex-mono-latin-600-normal'],
  ];
  return faces.map(([fam, w, st, file]) => {
    const b64 = fs.readFileSync(path.join(dir, file + '.woff2')).toString('base64');
    return `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};`
      + `font-display:swap;src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
  }).join('\n');
}
const FONTS = fontFaces();

function loadLessons() {
  const dir = path.join(B, 'lessons');
  return units.map(u => {
    const f = path.join(dir, u.id + '.js');
    if (!fs.existsSync(f)) return { ...u, lesson: null };
    delete require.cache[require.resolve(f)];
    return { ...u, lesson: require(f) };
  });
}

// The reader reads the lesson. The unit list, the crumb and the pager are how they get
// to it and away from it — counting those inflated every unit by about three minutes,
// which here was the difference between fitting a sitting and not.
const words = (html) => {
  const main = (html.match(/<main>([\s\S]*)<\/main>/) || [null, html])[1];
  return main
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<pre[\s\S]*?<\/pre>/g, '')
    .replace(/<nav class="pager"[\s\S]*?<\/nav>/g, '')
    .replace(/<footer class="src"[\s\S]*?<\/footer>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/).filter(Boolean).length;
};
const readMin = html => Math.max(5, Math.round(words(html) / 180));

// ---------------------------------------------------------------- the page shell

// The chevron that folds the unit list away, and the one that brings it back. The
// control sits ON the list, and the handle that restores it sits at the screen edge,
// because a control for a thing the reader cannot see has to be somewhere they can.
const CHEVRON = points => '<svg viewBox="0 0 12 20" aria-hidden="true"'
  + ' focusable="false"><polyline points="' + points + '" fill="none"'
  + ' stroke="currentColor" stroke-width="2" stroke-linecap="round"'
  + ' stroke-linejoin="round"/></svg>';

function shell({ title, crumb, body, rail, page }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<style>${FONTS}
${css}</style>
</head>
<body data-page="${esc(page)}">
<script>try{if(localStorage.getItem('rail')==='off')document.body.className+=' rail-off';}catch(e){}</script>
<header class="top">
<nav class="crumb" aria-label="where you are">${crumb}</nav>
<span class="spacer"></span>
<button type="button" class="theme" aria-label="switch theme">Theme</button>
</header>
<div class="page">
<aside class="rail">
<div class="rail-head"><h4>Units</h4>
<button type="button" class="railbtn" aria-label="Collapse the unit list"
 title="Collapse units">${CHEVRON('9,3 3,10 9,17')}</button></div>
${rail}
</aside>
<button type="button" class="rail-handle" aria-label="Show the unit list"
 title="Show units">${CHEVRON('3,3 9,10 3,17')}</button>
<main>${body}</main>
</div>
<script>${js}</script>
</body>
</html>
`;
}

function strip(all, hereId) {
  const rows = all.map(u => {
    const built = !!u.lesson;
    const cls = [u.id === hereId ? 'here' : '', built ? '' : 'todo']
      .filter(Boolean).join(' ');
    const label = `${u.n}. ${esc(u.title)}`;
    const cost = built ? `${u.read} min read · ${u.rep} min rep`
      : `about ${u.est.read + u.est.rep} min`;
    return `<li class="${cls}">${built ? `<a href="${u.id}.html">${label}</a>` : label}`
      + `<span class="cost">${cost}</span></li>`;
  }).join('');
  return `<ul class="strip">${rows}</ul>`
    + `<p><a href="index.html">Start page</a> · <a href="terms.html">Words and axes</a></p>`;
}

// ---------------------------------------------------------------- a unit

function renderUnit(u, all) {
  const L = u.lesson;
  const secs = L.sections.map(s => {
    const parts = s.parts.map(pt => typeof pt === 'string' ? pt
      : `<div class="part" data-part="${esc(pt.part)}">`
        + `${pt.title ? `<h3>${pt.title}</h3>` : ''}${pt.html}</div>`).join('\n');
    const nofig = s.nofig ? ` data-nofig="${esc(s.nofig)}"` : '';
    return `<section id="${esc(s.id)}" data-kind="${esc(s.kind)}"`
      + ` data-covers="${esc((s.covers || []).join(','))}"${nofig}>\n`
      + `<h2>${s.question}</h2>\n${parts}\n</section>`;
  }).join('\n');
  const toc = `<h4>On this page</h4><ul class="toc">`
    + L.sections.map(s => `<li><a href="#${esc(s.id)}">${s.short}</a></li>`).join('')
    + `</ul>`;
  const body = `<h1>${esc(u.title)}</h1>\n<p class="lede">${L.lede}</p>\n${secs}\n`
    + `${L.card ? dsl.card(L.card) : ''}\n`
    + `<nav class="pager" aria-label="previous and next">${pager(u, all)}</nav>`
    + `${L.sources ? `<footer class="src">${L.sources}</footer>` : ''}`;
  const crumb = `<a href="index.html">One cache, stacked</a><span>›</span>`
    + `<b>Unit ${u.n} of ${all.length}</b><span>›</span><span>${esc(u.title)}</span>`;
  return shell({
    title: `Unit ${u.n} · ${u.title}`,
    crumb, body, rail: strip(all, u.id) + toc, page: u.id,
  });
}

function pager(u, all) {
  const i = all.findIndex(x => x.id === u.id);
  const prev = all[i - 1], next = all[i + 1];
  const link = (x, cls) => !x ? ''
    : x.lesson
      ? `<a class="${cls}" href="${x.id}.html">`
        + `${cls === 'prev' ? '← ' : ''}Unit ${x.n}: ${esc(x.title)}`
        + `${cls === 'next' ? ' →' : ''}</a>`
      : `<span class="off">Unit ${x.n} is not built yet</span>`;
  return (prev ? link(prev, 'prev') : `<a class="prev" href="index.html">← Start page</a>`)
    + link(next, 'next');
}

// ---------------------------------------------------------------- the start page

function renderHub(all) {
  const built = all.filter(u => u.lesson);
  const total = all.reduce((a, u) =>
    a + (u.read || u.est.read) + (u.rep || u.est.rep), 0);
  const cut = 'u28';
  const list = `<ol class="units">` + all.map(u => {
    const ready = !!u.lesson;
    const cost = ready ? `${u.read} + ${u.rep} min`
      : `about ${u.est.read} + ${u.est.rep} min`;
    const row = `<li class="${ready ? '' : 'todo'}"><span class="num">${u.n}</span>`
      + `<span>${ready ? `<a href="${u.id}.html">${esc(u.title)}</a>` : esc(u.title)}`
      + `<span class="st">${ready ? 'ready' : 'planned'}</span></span>`
      + `<span class="cost">${cost}</span></li>`;
    return u.id === cut
      ? row + `<li class="cutline"><span class="num"></span><span class="muted">`
        + `Short of time? Everything above this line answers the opening and the four `
        + `follow-ups asked most often.</span><span class="cost"></span></li>`
      : row;
  }).join('') + `</ol>`;

  const body = `<h1>One cache, stacked</h1>
<p class="lede">Preparation for one interview question, in Java: design and build a cache
that has to throw something out when it is full. ${all.length} sittings of about an hour.
Each one teaches a mechanism with code that runs, lets you step through what it does one
change at a time, asks you to answer before it shows you anything, and ends with a drill
that fails when you get it wrong.</p>

<h2>What do we assume you already know?</h2>
<p>Java as you use it for LeetCode: classes, generics, <code>HashMap</code>,
<code>ArrayList</code>, exceptions, and how to say a running time. Nothing else. Every
other word is explained where it first appears, and they are all listed on the
<a href="terms.html">words and axes</a> page.</p>

<h2>What is in each sitting, and what it costs?</h2>
<p class="muted">The cost is reading time plus drill time. About
${Math.round(total / 60)} hours in all, and ${built.length} of ${all.length}
${built.length === 1 ? 'unit is' : 'units are'} ready so far.</p>
${list}

<h2>How do you know any of this is true?</h2>
<p>Every number on these pages was printed by a program you can run again. From the
<code>prep</code> folder: <code>bash stage.sh stage-01-core</code> compiles that stage and
re-runs its programs and its oracle; each recording on a page names the program that made
it. The depth behind each concern is in the earlier cache prep, and every mention of it
here is a link that opens that page.</p>

<h2>Your sittings</h2>
<div class="log">
<p class="muted">Kept in this browser only. Copy the box below somewhere safe if you
switch machines.</p>
<div class="add">
<label>Unit <input type="text" id="s-unit" size="4" value="1"></label>
<label>Minutes <input type="text" id="s-min" size="4"></label>
<label>Result <select id="s-res"><option>passed</option><option>failed</option>
<option>read only</option></select></label>
<label>Which check failed, or what you had to look up again
<input type="text" id="s-note" size="30"></label>
<button type="button" class="addrow primary">Add</button>
</div>
<div class="tablewrap"><table class="t"><thead><tr><th>date</th><th>unit</th>
<th>min</th><th>result</th><th>note</th><th></th></tr></thead><tbody></tbody></table></div>
<details><summary>Export or import</summary>
<textarea aria-label="your sittings as JSON"></textarea>
<p><button type="button" class="importrows">Import from the box</button>
<span class="import-msg muted"></span></p></details>
</div>`;
  const crumb = `<b>One cache, stacked</b><span>›</span><span>Start page</span>`;
  return shell({ title: 'One cache, stacked', crumb, body, rail: strip(all, null),
    page: 'index' });
}

// ---------------------------------------------------------------- words and axes

function readAxes() {
  const f = path.join(PLAN, 'values.tsv');
  if (!fs.existsSync(f)) return [];
  const byAxis = new Map();
  for (const line of fs.readFileSync(f, 'utf8').replace(/\r/g, '').split('\n').slice(1)) {
    if (!line.trim()) continue;
    const [id, axis, value, disposition, home, note] = line.split('\t');
    if (!byAxis.has(axis)) byAxis.set(axis, []);
    byAxis.get(axis).push({ id, value, disposition, home, note });
  }
  return [...byAxis].map(([axis, values]) => ({ axis, values }));
}

function renderTerms(all, ledger) {
  const rows = ledger.map(e =>
    `<tr><td><code>${esc(e.term)}</code></td>`
    + `<td><a href="${e.page}.html#${e.section}">${esc(e.where)}</a></td></tr>`).join('');
  const axes = readAxes().map(a => {
    const body = a.values.map(v => {
      const u = all.find(x => x.id === v.home);
      const where = !u ? `<span class="muted">${esc(v.note || '')}</span>`
        : u.lesson ? `<a href="${u.id}.html">Unit ${u.n}</a>`
          : `<span class="muted">Unit ${u.n}, not built yet</span>`;
      const how = v.disposition === 'BUILT'
        ? 'built and run'
        : `<span class="muted">told, not built: ${esc(v.note || '')}</span>`;
      return [esc(v.value), how, where];
    });
    return `<h3>${esc(a.axis.replace(/^\d+\s/, ''))}</h3>`
      + dsl.table(['what the interviewer can name', 'how it is covered', 'where'], body);
  }).join('');
  const body = `<h1>Words and axes</h1>
<p class="lede">Two lists. First, every word these pages teach, with the place that
teaches it — generated out of the pages themselves, so it cannot drift from them. Then
every dimension an interviewer can vary, with every value on it and where each one is
covered.</p>
<h2>Every word, in the order it is taught</h2>
<div class="tablewrap"><table class="t"><thead><tr><th>word</th><th>taught in</th></tr>
</thead><tbody>${rows || '<tr><td colspan="2" class="muted">No words yet.</td></tr>'}
</tbody></table></div>
<h2>Every dimension, and every value on it</h2>
${axes}`;
  const crumb = `<a href="index.html">One cache, stacked</a><span>›</span>`
    + `<b>Words and axes</b>`;
  return shell({ title: 'Words and axes', crumb, body, rail: strip(all, null),
    page: 'terms' });
}

// ---------------------------------------------------------------- go

function main() {
  const all = loadLessons();
  for (const u of all) {
    if (!u.lesson) continue;
    u.read = readMin(renderUnit(u, all));
    u.rep = u.lesson.repMinutes;
  }
  const pages = [];
  for (const u of all) {
    if (!u.lesson) continue;
    const html = renderUnit(u, all);
    fs.writeFileSync(path.join(OUT, u.id + '.html'), html);
    pages.push({ id: u.id, html });
  }
  const hub = renderHub(all);
  fs.writeFileSync(path.join(OUT, 'index.html'), hub);
  const ledger = termScan.scan([{ id: 'index', html: hub }, ...pages]).ledger;
  fs.writeFileSync(path.join(OUT, 'terms.html'), renderTerms(all, ledger));
  fs.mkdirSync(path.join(B, 'out'), { recursive: true });
  fs.writeFileSync(path.join(B, 'out', 'ledger.json'), JSON.stringify(ledger, null, 1));
  console.log('built index.html, terms.html, '
    + pages.map(p => p.id + '.html').join(', ')
    + ` · ${ledger.length} words in the ledger`);
  for (const u of all) {
    if (u.lesson) {
      console.log(`  ${u.id}: ${u.read} min read + ${u.rep} min rep = `
        + `${u.read + u.rep} min (planned ${u.total})`);
    }
  }
}

main();
