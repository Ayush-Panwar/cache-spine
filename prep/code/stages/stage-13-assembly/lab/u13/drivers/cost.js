'use strict';
// What each stage cost, counted from the files: every stage of the fixed destination
// (design/stages) against the stage before it. The product only: the role folders,
// not lab/ and not out/.
//
//   node lab/u13/drivers/cost.js     (run-all.sh runs it into lab/u13/runs/cost.txt)
//
// For each stage: the classes it added, the classes it changed, the classes it left
// alone, the lines it added to classes that already existed, and the lines of an
// earlier stage it took out or rewrote. Lines are compared whole, by the longest
// common subsequence of the two files: a line of the old file that is not in it was
// taken out or rewritten; a line of the new file that is not in it was added.
// Entry files (*Main.java) are left out: Main gains a requirement and a ledger line
// in every stage, and that is bookkeeping, not design.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..',
  'design', 'stages');

function classes(stage) {
  const out = [];
  (function walk(dir, rel) {
    for (const name of fs.readdirSync(dir).sort()) {
      const abs = path.join(dir, name);
      const r = rel ? rel + '/' + name : name;
      if (fs.statSync(abs).isDirectory()) {
        if (r === 'lab' || r === 'out') continue;
        walk(abs, r);
      } else if (/\.java$/.test(name) && !(rel === '' && /Main\.java$/.test(name))) {
        out.push(r);
      }
    }
  })(path.join(ROOT, stage), '');
  return out;
}

function common(a, b) {
  let row = new Int32Array(b.length + 1);
  for (let i = a.length - 1; i >= 0; i--) {
    const next = new Int32Array(b.length + 1);
    for (let j = b.length - 1; j >= 0; j--) {
      next[j] = a[i] === b[j] ? row[j + 1] + 1 : Math.max(row[j], next[j + 1]);
    }
    row = next;
  }
  return row[0];
}

const lines = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '').split('\n');
const pad = (s, w) => String(s).padStart(w);

const stages = fs.readdirSync(ROOT).filter(d => /^stage-\d\d-/.test(d)).sort();
console.log('stage       new chgd same  add rewr  the classes changed');
let diffs = 0, totalNew = 0, totalRewritten = 0, zero = 0, core = 0, builder = 0;
for (let s = 1; s < stages.length; s++) {
  const prev = path.join(ROOT, stages[s - 1]);
  const here = path.join(ROOT, stages[s]);
  let added = 0, changed = 0, same = 0, plus = 0, minus = 0;
  const names = [];
  for (const f of classes(stages[s])) {
    if (!fs.existsSync(path.join(prev, f))) { added++; continue; }
    const a = lines(path.join(prev, f)), b = lines(path.join(here, f));
    if (a.join('\n') === b.join('\n')) { same++; continue; }
    const kept = common(a, b);
    changed++;
    plus += b.length - kept;
    minus += a.length - kept;
    names.push(path.basename(f, '.java'));
  }
  console.log(stages[s].replace(/^stage-/, '').padEnd(11) + ' ' + pad(added, 3) + ' '
    + pad(changed, 4) + ' ' + pad(same, 4) + ' ' + pad(plus, 4) + ' ' + pad(minus, 4)
    + '  ' + names.join(' '));
  diffs++;
  totalNew += added;
  totalRewritten += minus;
  if (minus === 0) zero++;
  if (names.includes('Cache')) core++;
  if (names.includes('CacheBuilder')) builder++;
}
console.log('add: lines added to classes that already existed');
console.log('rewr: lines of an earlier stage taken out or rewritten');
console.log(`diffs ${diffs}; classes added ${totalNew}; earlier lines rewritten `
  + `${totalRewritten}; stages that rewrote none: ${zero}`);
console.log(`services/Cache.java changed in ${core} of ${diffs} stages, `
  + `CacheBuilder in ${builder}`);
console.log(diffs === 15
  ? `VERDICT: PASS  ${diffs} diffs: ${totalNew} classes added, ${totalRewritten} `
    + `earlier lines rewritten, Cache changed in ${core}`
  : `VERDICT: FAIL  expected 15 diffs between 16 stages, counted ${diffs}`);
