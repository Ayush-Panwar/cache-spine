'use strict';
// Records, for each card folder, what it changed in the product against the final
// solution (design/final): DIFF.json in the page system's format, and a line a
// person can read in lab/u16/runs/diff.txt. Lab files are not the product and are
// not diffed.
//
//   node prep/drills/u16/record.js
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const FINAL = path.resolve(HERE, '..', '..', '..', 'design', 'final');
const CARDS = ['push-pull', 'first-once', 'expiring', 'tests'];

function walk(dir, base, out) {
  for (const name of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, name);
    const rel = base ? base + '/' + name : name;
    if (fs.statSync(abs).isDirectory()) {
      if (rel === 'lab' || rel === 'out' || rel === 'attempt') continue;
      walk(abs, rel, out);
    } else if (/\.java$/.test(name)) out.push(rel);
  }
  return out;
}
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
  .replace(/\n$/, '').split('\n');

// The lines of b that are not in the longest common subsequence with a.
function added(a, b) {
  const n = a.length, m = b.length;
  const L = [];
  for (let i = 0; i <= n; i++) L.push(new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const add = [];
  let i = 0, j = 0, removed = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { i++; removed++; }
    else { add.push(j + 1); j++; }
  }
  removed += n - i;
  while (j < m) add.push(++j);
  return { add, removed };
}

for (const card of CARDS) {
  const dir = path.join(HERE, card);
  const now = walk(dir, '', []);
  const before = walk(FINAL, '', []);
  const files = {};
  let same = 0, plus = 0, minus = 0;
  const lines = [];
  for (const rel of now) {
    const b = read(path.join(dir, rel));
    if (!before.includes(rel)) {
      files[rel] = { status: 'new', lines: b.length,
        added: b.map((_, k) => k + 1), changed: [], removed: 0 };
      plus += b.length;
      lines.push(`  new      ${rel}  ${b.length} lines`);
      continue;
    }
    const a = read(path.join(FINAL, rel));
    if (a.join('\n') === b.join('\n')) { same++; continue; }
    const d = added(a, b);
    files[rel] = { status: 'changed', lines: b.length, added: d.add, changed: [],
      removed: d.removed };
    plus += d.add.length; minus += d.removed;
    lines.push(`  changed  ${rel}  ${d.add.length} lines added, ${d.removed} removed`
      + (d.add.length ? `  (lines ${d.add[0]} to ${d.add[d.add.length - 1]})` : ''));
  }
  const gone = before.filter(f => !now.includes(f));
  fs.writeFileSync(path.join(dir, 'DIFF.json'), JSON.stringify(
    { stage: 'drills/u16/' + card, previous: 'design/final', files }, null, 1) + '\n');
  const touched = Object.keys(files).length;
  const ok = gone.length === 0;
  const text = [`${card}: the product files of this folder against design/final`,
    `  files identical: ${same} of ${before.length}`,
    ...lines,
    `  product files touched: ${touched}; lines added: ${plus}; lines removed: ${minus}`,
    ok ? `VERDICT: PASS  ${same} of ${before.length} product files identical to design/final;`
      + ` ${touched} touched, ${plus} lines added`
      : `VERDICT: FAIL  ${gone.length} product files of the final solution are missing`,
  ].join('\n') + '\n';
  fs.mkdirSync(path.join(dir, 'lab', 'u16', 'runs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lab', 'u16', 'runs', 'diff.txt'), text);
  process.stdout.write(text);
}
