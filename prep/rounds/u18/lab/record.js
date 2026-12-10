'use strict';
// Records what each part of the model answer changed against the part before it.
//
//   node lab/record.js <folder of compiled classes, one sub-folder per part>
//
// Writes model/partN/DIFF.json (the page system's format, the same line diff as
// prep/code/record-diff.js), an empty DIFF.json at the round's root (so the page can
// show lab files), and lab/runs/cost.txt: per part, the lines added, the lines
// rewritten, the lines removed, and how many declarations of the part before are no
// longer there in the same form (javap -p over the compiled classes: every class,
// field and method, private ones included). It ends in one VERDICT line.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2]);
const PARTS = ['part1', 'part2', 'part3', 'part4'];
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
  .replace(/\n$/, '').split('\n');

function diffLines(a, b) {
  const n = a.length, m = b.length;
  const L = [];
  for (let i = 0; i <= n; i++) L.push(new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push(['same', i, j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { ops.push(['del', i, -1]); i++; }
    else { ops.push(['add', -1, j]); j++; }
  }
  while (i < n) ops.push(['del', i++, -1]);
  while (j < m) ops.push(['add', -1, j++]);
  const added = [], changed = [], was = {};
  for (let k = 0; k < ops.length; k++) {
    if (ops[k][0] !== 'add') continue;
    let back = k - 1;
    while (back >= 0 && ops[back][0] === 'add') back--;
    if (back >= 0 && ops[back][0] === 'del') {
      changed.push(ops[k][2] + 1);
      was[ops[k][2] + 1] = a[ops[back][1]];
      ops[back][0] = 'paired';
    } else added.push(ops[k][2] + 1);
  }
  const gone = [];
  let lastNew = 0;
  for (const o of ops) {
    if (o[0] === 'same' || o[0] === 'add') { lastNew = o[2] + 1; continue; }
    if (o[0] !== 'del') continue;
    const blk = gone[gone.length - 1];
    if (blk && blk.after === lastNew) blk.lines.push(a[o[1]]);
    else gone.push({ after: lastNew, lines: [a[o[1]]] });
  }
  return { added, changed, removed: ops.filter(o => o[0] === 'del').length, was, gone };
}

const javaFiles = dir => fs.readdirSync(dir).filter(f => f.endsWith('.java')).sort();

// Every declaration of a part's compiled classes, one string each.
function declarations(part) {
  const dir = path.join(OUT, part);
  const classes = fs.readdirSync(dir).filter(f => f.endsWith('.class'))
    .map(f => f.replace(/\.class$/, '')).sort();
  const text = execFileSync('javap', ['-p', '-cp', dir, ...classes], { encoding: 'utf8' });
  const out = [];
  let cls = '';
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (/^Compiled from/.test(line) || line.trim() === '}' || !line.trim()) continue;
    if (!line.startsWith(' ')) { cls = line.replace(/\s*\{$/, ''); out.push(cls); continue; }
    if (/lambda\$/.test(line)) continue;        // the compiler's names for lambdas
    out.push(cls + ' :: ' + line.trim());
  }
  return out;
}

const rows = [];
let reshapes = 0;
PARTS.forEach((part, idx) => {
  const dir = path.join(ROOT, 'model', part);
  const prev = idx ? path.join(ROOT, 'model', PARTS[idx - 1]) : null;
  const files = {};
  let add = 0, chg = 0, rem = 0, fresh = 0, total = 0;
  for (const f of javaFiles(dir)) {
    const now = read(path.join(dir, f));
    total += now.length;
    if (!prev || !fs.existsSync(path.join(prev, f))) {
      files[f] = { status: 'new', lines: now.length, added: now.map((_, k) => k + 1),
        changed: [], removed: 0 };
      fresh++;
      add += now.length;
      continue;
    }
    const d = diffLines(read(path.join(prev, f)), now);
    files[f] = { status: d.added.length || d.changed.length || d.removed ? 'changed' : 'same',
      lines: now.length, added: d.added, changed: d.changed, removed: d.removed,
      was: d.was, gone: d.gone };
    add += d.added.length; chg += d.changed.length; rem += d.removed;
  }
  fs.writeFileSync(path.join(dir, 'DIFF.json'), JSON.stringify({
    stage: 'model/' + part, previous: idx ? 'model/' + PARTS[idx - 1] : null,
    files, removedFiles: [], retiredDrivers: [], lab: [] }, null, 1) + '\n');
  const decl = declarations(part);
  let lost = [];
  if (idx) {
    const before = declarations(PARTS[idx - 1]);
    lost = before.filter(d => !decl.includes(d));
    reshapes += lost.length;
  }
  rows.push({ part, total, fresh, add, chg, rem, decl: decl.length, lost });
});

fs.writeFileSync(path.join(ROOT, 'DIFF.json'), JSON.stringify({
  stage: 'rounds/u18', previous: null, files: {}, removedFiles: [], retiredDrivers: [],
  lab: [] }, null, 1) + '\n');

const lines = ['The model answer, part by part, each against the part before it.',
  '(lab/record.js: a line diff of the .java files, and javap -p of the compiled classes)',
  '',
  'part    lines  added  rewritten  removed  new files  declarations  of the part before,',
  '                                                                  changed or gone'];
for (const r of rows) {
  const c = (v, w) => String(v).padStart(w);
  lines.push(`${r.part}  ${c(r.total, 5)}  ${c(r.add, 5)}  ${c(r.chg, 9)}  ${c(r.rem, 7)}`
    + `  ${c(r.fresh, 9)}  ${c(r.decl, 12)}  ${c(r.lost.length, 8)}`);
  for (const l of r.lost) lines.push('    no longer there in that form: ' + l);
}
const rewritten = rows.slice(1).reduce((a, r) => a + r.chg, 0);
const removed = rows.slice(1).reduce((a, r) => a + r.rem, 0);
lines.push('');
lines.push(`parts 2 to 4 together: ${rewritten} lines rewritten, ${removed} lines removed,`);
lines.push(`${reshapes} declarations changed or gone`);
lines.push(reshapes === 0
  ? `VERDICT: PASS  no part changed the name, type or signature of anything an earlier part had`
  : `VERDICT: FAIL  ${reshapes} declarations of an earlier part changed or went`);
fs.writeFileSync(path.join(ROOT, 'lab', 'runs', 'cost.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
