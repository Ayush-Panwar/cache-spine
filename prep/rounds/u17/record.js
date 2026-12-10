'use strict';
// Records what the twist cost, as a diff of whole folders.
//
//   node prep/rounds/u17/record.js
//       the model answer (model/at30 -> model/at45) and the wrong version
//       (model/at30 -> wrong/twist): DIFF.json in each folder, in the page system's
//       format, and runs/twist-cost.txt for a person to read.
//   node prep/rounds/u17/record.js --between <before> <after>
//       the same count for any two folders; grade.sh uses it on your own attempt.
//
// Main.java is the entry file: it is recorded, and not counted in the cost.
const fs = require('fs');
const path = require('path');

const HERE = __dirname;

function walk(dir, base, out) {
  for (const name of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, name);
    const rel = base ? base + '/' + name : name;
    if (fs.statSync(abs).isDirectory()) {
      if (name === 'out' || name === 'lab') continue;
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

function between(beforeDir, afterDir) {
  const before = beforeDir ? walk(beforeDir, '', []) : [];
  const now = walk(afterDir, '', []);
  const files = {};
  const lines = [];
  const c = { fresh: 0, changed: 0, same: 0, plusNew: 0, plusOld: 0, minus: 0 };
  for (const rel of now) {
    const b = read(path.join(afterDir, rel));
    const entry = rel === 'Main.java';
    if (!before.includes(rel)) {
      files[rel] = { status: 'new', lines: b.length,
        added: b.map((_, k) => k + 1), changed: [], removed: 0 };
      if (!entry) {
        c.fresh++; c.plusNew += b.length;
        lines.push(`  new      ${rel}  ${b.length} lines`);
      }
      continue;
    }
    const a = read(path.join(beforeDir, rel));
    if (a.join('\n') === b.join('\n')) {
      files[rel] = { status: 'unchanged', lines: b.length, added: [], changed: [],
        removed: 0 };
      if (!entry) c.same++;
      continue;
    }
    const d = added(a, b);
    files[rel] = { status: 'changed', lines: b.length, added: d.add, changed: [],
      removed: d.removed };
    if (!entry) {
      c.changed++; c.plusOld += d.add.length; c.minus += d.removed;
      lines.push(`  changed  ${rel}  ${d.add.length} lines added, ${d.removed} removed`);
    }
  }
  const gone = before.filter(f => f !== 'Main.java' && !now.includes(f));
  lines.push(`  files new: ${c.fresh}; files changed: ${c.changed}; untouched: ${c.same}`);
  lines.push(`  lines added in new files: ${c.plusNew}`);
  lines.push(`  lines added in files that already existed: ${c.plusOld}; lines removed:`
    + ` ${c.minus}`);
  return { files, lines, c, gone };
}

if (process.argv[2] === '--between') {
  const r = between(path.resolve(process.argv[3]), path.resolve(process.argv[4]));
  process.stdout.write('your twist, as a diff against what passed the core'
    + ' (Main.java not counted)\n' + r.lines.join('\n') + '\n');
  process.exit(0);
}

const AT30 = path.join(HERE, 'model', 'at30');
const save = (dir, previous, r) => fs.writeFileSync(path.join(dir, 'DIFF.json'),
  JSON.stringify({ stage: path.relative(HERE, dir).replace(/\\/g, '/'), previous,
    files: r.files }, null, 1) + '\n');

save(AT30, 'an empty folder', between(null, AT30));
const model = between(AT30, path.join(HERE, 'model', 'at45'));
save(path.join(HERE, 'model', 'at45'), 'model/at30', model);
const core = between(AT30, path.join(HERE, 'wrong', 'core'));
save(path.join(HERE, 'wrong', 'core'), 'model/at30', core);
const branch = between(AT30, path.join(HERE, 'wrong', 'twist'));
save(path.join(HERE, 'wrong', 'twist'), 'model/at30', branch);

const cacheOf = r => r.files['services/Cache.java'];
const ok = model.gone.length === 0 && branch.gone.length === 0;
const text = [
  'what the twist cost, as a diff of the product files (the entry file is not counted)',
  'the seam: model/at30 -> model/at45',
  ...model.lines,
  'the branch inside the cache: model/at30 -> wrong/twist',
  ...branch.lines,
  ok ? `VERDICT: PASS  lines added to Cache.java: the seam ${cacheOf(model).added.length},`
    + ` the branch ${cacheOf(branch).added.length}; new files: ${model.c.fresh} and`
    + ` ${branch.c.fresh}`
    : 'VERDICT: FAIL  a file of the minute-thirty answer is missing after the twist',
].join('\n') + '\n';
fs.mkdirSync(path.join(HERE, 'runs'), { recursive: true });
fs.writeFileSync(path.join(HERE, 'runs', 'twist-cost.txt'), text);
process.stdout.write(text);
