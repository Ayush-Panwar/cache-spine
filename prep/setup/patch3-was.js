// setup/patch3-was.js (2026-10-03, learner's request): a changed line shows the line it replaced.
//   - record-diff.js records the OLD TEXT of every changed line (was) and every removed block,
//     with the place it left (gone: [{ after: <new line number, 0 = top>, lines: [...] }])
//   - dsl.js renders them hidden, right under the changed line / at the place they left
//   - client.js toggles them on click (and Enter / Space); style.css shows them all in print
//   - the key under a changed file says so
// As in D:/LLD/ratelimiter/articles/09-two-threads.html (pre.dv .m-chg and .was).
// All-or-nothing per file. Run from prep/:  node setup/patch3-was.js
const fs = require('fs');
function patch(f, pairs) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('PATCH3-WAS')) { console.log(f + ': already patched'); return; }
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(f + ' anchor missing: ' + a.slice(0, 60)); s = s.replace(a, b); }
  fs.writeFileSync(f, s);
  console.log('patched ' + f);
}

// ------------------------------------------------------------------ record-diff.js
patch('code/record-diff.js', [
  [`  const added = [], changed = [];
  for (let k = 0; k < ops.length; k++) {
    if (ops[k][0] !== 'add') continue;
    // an insertion immediately preceded by a deletion is a rewritten line
    let back = k - 1;
    while (back >= 0 && ops[back][0] === 'add') back--;
    if (back >= 0 && ops[back][0] === 'del') { changed.push(ops[k][2] + 1); ops[back][0] = 'paired'; }
    else added.push(ops[k][2] + 1);
  }
  const removed = ops.filter(o => o[0] === 'del').length;
  return { added, changed, removed };`,
   `  // PATCH3-WAS: the old text is recorded too, so a page can show a changed line as it was.
  const added = [], changed = [], was = {};
  for (let k = 0; k < ops.length; k++) {
    if (ops[k][0] !== 'add') continue;
    // an insertion immediately preceded by a deletion is a rewritten line
    let back = k - 1;
    while (back >= 0 && ops[back][0] === 'add') back--;
    if (back >= 0 && ops[back][0] === 'del') {
      changed.push(ops[k][2] + 1);
      was[ops[k][2] + 1] = a[ops[back][1]];      // the line this one replaced
      ops[back][0] = 'paired';
    } else added.push(ops[k][2] + 1);
  }
  // What is left as 'del' was removed outright. Group it into blocks, each with the
  // place it left: the new file's line it used to follow (0 = the top of the file).
  const gone = [];
  let lastNew = 0;
  for (const o of ops) {
    if (o[0] === 'same' || o[0] === 'add') { lastNew = o[2] + 1; continue; }
    if (o[0] !== 'del') continue;
    const blk = gone[gone.length - 1];
    if (blk && blk.after === lastNew) blk.lines.push(a[o[1]]);
    else gone.push({ after: lastNew, lines: [a[o[1]]] });
  }
  const removed = ops.filter(o => o[0] === 'del').length;
  return { added, changed, removed, was, gone };`],
  [`      changed: d.changed,
      removed: d.removed,
    };`,
   `      changed: d.changed,
      removed: d.removed,
      was: d.was,      // { "<new line number>": "the line it replaced" }
      gone: d.gone,    // [{ after: <new line number>, lines: [removed lines] }]
    };`],
]);

// ------------------------------------------------------------------ dsl.js
patch('build/dsl.js', [
  [`  const added = new Set(record.added);
  const changed = new Set(record.changed);
  const coloured = highlightBlock(lines);`,
   `  const added = new Set(record.added);
  const changed = new Set(record.changed);
  const coloured = highlightBlock(lines);
  // PATCH3-WAS: the line a changed line replaced, and the blocks removed outright, from the
  // recorded diff. Rendered hidden as SIBLINGS of the line (never inside it, so the line's own
  // text still equals the file); a click on the changed line or on the marker shows them.
  const wasOf = record.was || {};
  const goneAfter = new Map((record.gone || []).map(g => [g.after, g.lines]));
  const goneBlock = ls => \`<span class="gone" tabindex="0" role="button" aria-expanded="false"\`
    + \` title="click to see what was removed here">\`
    + \`<span class="gone-n">\${ls.length} line\${ls.length === 1 ? '' : 's'} left here</span>\`
    + ls.map(l => \`<span class="was">\${esc(l)}</span>\`).join('') + \`</span>\`;`],
  [`    for (let no = r.from; no <= r.to; no++) {
      const cls = !mark ? ''
        : added.has(no) ? ' add' : changed.has(no) ? ' chg' : ' same';
      code.push(\`<span class="fl\${cls}"><span class="ln" data-n="\${no}">\${no}</span>\`
        + \`\${coloured[no - 1]}</span>\`);
    }`,
   `    for (let no = r.from; no <= r.to; no++) {
      const cls = !mark ? ''
        : added.has(no) ? ' add' : changed.has(no) ? ' chg' : ' same';
      const hasWas = mark && changed.has(no) && wasOf[no] !== undefined;
      if (mark && no === 1 && goneAfter.has(0)) code.push(goneBlock(goneAfter.get(0)));
      code.push(\`<span class="fl\${cls}"\`
        + (hasWas ? \` tabindex="0" role="button" aria-expanded="false"\`
          + \` title="click to see this line as it was"\` : '')
        + \`><span class="ln" data-n="\${no}">\${no}</span>\`
        + \`\${coloured[no - 1]}</span>\`);
      if (hasWas) code.push(\`<span class="was">\${esc(wasOf[no])}</span>\`);
      if (mark && goneAfter.has(no)) code.push(goneBlock(goneAfter.get(no)));
    }`],
  [`      + \`<span class="k-same">as it was before</span></p>\`;`,
   `      + \`<span class="k-same">as it was before</span>\`
      + (Object.keys(wasOf).length || goneAfter.size
        ? \`<span class="k-was">click a changed line to see it as it was\`
          + (goneAfter.size ? \`; click “lines left here” to see what was removed\` : '')
          + \` (all shown when printed)</span>\` : '')
      + \`</p>\`;`],
]);

// ------------------------------------------------------------------ style.css
patch('build/style.css', [
  [`.fl.add .ln, .fl.chg .ln { color: var(--ink); }`,
   `.fl.add .ln, .fl.chg .ln { color: var(--ink); }
/* PATCH3-WAS: a changed line shows, on a click, the line it replaced; a marker shows a removed block */
.fl.chg[role="button"] { cursor: pointer; }
.fl.chg[role="button"]:focus-visible, .gone:focus-visible { outline: 2px solid var(--hot); outline-offset: -2px; }
.filebench .was { display: none; white-space: pre; color: var(--muted); text-decoration: line-through; }
.filebench .was::before { content: "was:"; display: inline-block; width: 3.2em; padding-right: 1em;
  text-align: right; font-size: 0.85em; text-decoration: none; color: var(--warn); }
.fl.chg.open + .was { display: block; background: var(--warn-bg); box-shadow: inset 3px 0 0 var(--warn); }
.gone { display: block; white-space: pre; cursor: pointer; }
.gone-n { display: block; padding-left: 4.4em; font-size: 0.85em; font-style: italic; color: var(--muted);
  border-top: 1px dashed var(--line-strong); border-bottom: 1px dashed var(--line-strong); }
.gone-n::before { content: "\\25B8  "; }
.gone.open .gone-n::before { content: "\\25BE  "; }
.gone.open .was { display: block; }
.fl-key .k-was::before { background: transparent; border-style: dashed; }
@media print { .filebench .was { display: block; } }`],
]);

// ------------------------------------------------------------------ client.js
patch('build/client.js', [
  [`  /* ---- theme: system, light, dark ---- */`,
   `  /* ---- PATCH3-WAS: a changed line opens the line it replaced; a marker opens a removed block ---- */
  function toggleWas(el) {
    var open = !el.classList.contains('open');
    el.classList.toggle('open', open);
    el.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function wasTarget(t) {
    while (t && t !== document) {
      if (t.classList && (t.classList.contains('gone')
        || (t.classList.contains('chg') && t.getAttribute('role') === 'button'))) return t;
      t = t.parentNode;
    }
    return null;
  }
  document.addEventListener('click', function (e) {
    var sel = window.getSelection && String(window.getSelection());
    if (sel) return;                       /* selecting code to copy is not a click */
    var t = wasTarget(e.target);
    if (t) toggleWas(t);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = wasTarget(e.target);
    if (t && t === e.target) { e.preventDefault(); toggleWas(t); }
  });

  /* ---- theme: system, light, dark ---- */`],
]);
