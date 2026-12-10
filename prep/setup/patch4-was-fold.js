// setup/patch4-was-fold.js (2026-10-03, learner: "we don't need this '1 line left here', clicking
// the changed line gives us that already"). Removed lines that sit next to a changed line are now
// shown by clicking THAT line, together with the line it replaced, in their old order. A marker
// remains only where lines were removed with no changed line beside them (nothing else to click).
// Run from prep/:  node setup/patch4-was-fold.js
const fs = require('fs');
function patch(f, pairs) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('PATCH4-FOLD')) { console.log(f + ': already patched'); return; }
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(f + ' anchor missing: ' + a.slice(0, 60)); s = s.replace(a, b); }
  fs.writeFileSync(f, s);
  console.log('patched ' + f);
}

patch('build/dsl.js', [
  [`  const wasOf = record.was || {};
  const goneAfter = new Map((record.gone || []).map(g => [g.after, g.lines]));`,
   `  const wasOf = record.was || {};
  // PATCH4-FOLD: a removed block next to a changed line opens with that line, in the old order
  // (lines removed just above it first, then the line it replaced, then lines removed just
  // below). Only a block with no changed line beside it keeps a marker of its own.
  const oldOf = new Map();           // changed line number -> the old lines it stands for
  for (const no of Object.keys(wasOf)) oldOf.set(+no, [wasOf[no]]);
  const goneAfter = new Map();
  for (const g of (record.gone || [])) {
    if (oldOf.has(g.after + 1)) oldOf.set(g.after + 1, [...g.lines, ...oldOf.get(g.after + 1)]);
    else if (oldOf.has(g.after)) oldOf.set(g.after, [...oldOf.get(g.after), ...g.lines]);
    else goneAfter.set(g.after, g.lines);
  }`],
  [`      const hasWas = mark && changed.has(no) && wasOf[no] !== undefined;`,
   `      const hasWas = mark && changed.has(no) && oldOf.has(no);`],
  [`          + \` title="click to see this line as it was"\` : '')`,
   `          + \` title="click to see what was here before"\` : '')`],
  [`      if (hasWas) code.push(\`<span class="was">\${esc(wasOf[no])}</span>\`);`,
   `      if (hasWas) code.push(\`<span class="was-grp">\`
        + oldOf.get(no).map(l => \`<span class="was">\${esc(l)}</span>\`).join('') + \`</span>\`);`],
  [`        ? \`<span class="k-was">click a changed line to see it as it was\`
          + (goneAfter.size ? \`; click “lines left here” to see what was removed\` : '')`,
   `        ? \`<span class="k-was">click a changed line to see what was there before\`
          + (goneAfter.size ? \`; “lines left here” marks lines removed with no changed line beside them\` : '')`],
]);

patch('build/style.css', [
  [`.fl.chg.open + .was { display: block; background: var(--warn-bg); box-shadow: inset 3px 0 0 var(--warn); }`,
   `/* PATCH4-FOLD: the old lines sit in one group right after their changed line */
.was-grp { display: block; }
.fl.chg.open + .was-grp .was { display: block; background: var(--warn-bg); box-shadow: inset 3px 0 0 var(--warn); }`],
]);
