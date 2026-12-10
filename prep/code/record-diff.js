'use strict';
// Records each stage's diff against the stage before it.
//
//   node record-diff.js            records every stage
//   node record-diff.js stage-01   records one
//
// Writes, inside each stage folder:
//   DIFF.json  what the page reads: per product file, its status and which of its
//              lines were added or changed since the previous stage
//   DIFF.md    the same thing for a person opening the folder
//
// The PRODUCT is everything at the stage root except lab/ and out/: the entry file
// and the role folders. lab/ is this stage's own drivers, wrong versions and runs;
// it is not carried forward, so it is listed but not diffed.
//
// A page may not mark a line this file did not record, and may not leave a recorded
// file unshown. The gate `stage-diff` checks both directions.

const fs = require('fs');
const path = require('path');

const STAGES = path.join(__dirname, 'stages');
// The stage before is taken from the fixed destination (CORRECTIONS T10): design/stages/<previous>.
// By T10 a built stage is byte-identical to its target, so the diff is the same; and a unit built
// in parallel (prep/chain-par.js) can record its diff before the unit before it has finished.
const DESIGN = path.join(__dirname, '..', '..', 'design', 'stages');
function previousInDesign(name) {
  const all = fs.existsSync(DESIGN) ? fs.readdirSync(DESIGN).filter(d => /^stage-\d\d-/.test(d)).sort() : [];
  const i = all.indexOf(name);
  return i > 0 ? all[i - 1] : null;
}

function stageNames() {
  return fs.readdirSync(STAGES)
    .filter(d => /^stage-\d\d-/.test(d))
    .filter(d => fs.statSync(path.join(STAGES, d)).isDirectory())
    .sort();
}

function walk(dir, base, out) {
  for (const name of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, name);
    const rel = base ? base + '/' + name : name;
    if (fs.statSync(abs).isDirectory()) {
      if (rel === 'lab' || rel === 'out' || name === '.git') continue;
      walk(abs, rel, out);
    } else if (/\.java$/.test(name)) {
      out.push(rel);
    }
  }
  return out;
}

function labFiles(stageDir) {
  const lab = path.join(stageDir, 'lab');
  if (!fs.existsSync(lab)) return [];
  const out = [];
  (function rec(dir, base) {
    for (const name of fs.readdirSync(dir).sort()) {
      const abs = path.join(dir, name);
      const rel = base + '/' + name;
      if (fs.statSync(abs).isDirectory()) rec(abs, rel);
      else out.push(rel);
    }
  })(lab, 'lab');
  return out;
}

// The trailing newline is not a line. A page shows the file's lines; this counts the
// same ones, so the counts on the page and the counts here cannot differ by one.
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
  .replace(/\n$/, '').split('\n');

// Longest common subsequence over lines, then a pass that pairs a deletion with the
// insertion that replaced it, so a rewritten line reads as "changed", not as one
// line gone and a different line arrived.
function diffLines(a, b) {
  const n = a.length, m = b.length;
  const L = [];
  for (let i = 0; i <= n; i++) L.push(new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1
        : Math.max(L[i + 1][j], L[i][j + 1]);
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

  // PATCH3-WAS: the old text is recorded too, so a page can show a changed line as it was.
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
  return { added, changed, removed, was, gone };
}

function retiredFor(dir) {
  const p = path.join(dir, 'retired-drivers.tsv');
  if (!fs.existsSync(p)) return [];
  return fs.readFileSync(p, 'utf8').split('\n')
    .map(l => l.trim()).filter(l => l && !l.startsWith('#'))
    .map(l => {
      const [driver, ...rest] = l.split('\t');
      return { driver: driver.trim(), reason: rest.join(' ').trim() };
    })
    .filter(r => r.driver && r.reason);
}

function recordOne(stages, idx) {
  const name = stages[idx];
  const dir = path.join(STAGES, name);
  const prev = previousInDesign(name) || (idx > 0 ? stages[idx - 1] : null);
  const prevDir = prev ? (fs.existsSync(path.join(DESIGN, prev)) ? path.join(DESIGN, prev) : path.join(STAGES, prev)) : null;

  const now = walk(dir, '', []);
  const before = prevDir ? walk(prevDir, '', []) : [];
  const files = {};

  for (const rel of now) {
    const nowLines = read(path.join(dir, rel));
    if (!before.includes(rel)) {
      files[rel] = {
        status: 'new',
        lines: nowLines.length,
        added: nowLines.map((_, k) => k + 1),
        changed: [],
        removed: 0,
      };
      continue;
    }
    const wasLines = read(path.join(prevDir, rel));
    const d = diffLines(wasLines, nowLines);
    files[rel] = {
      status: d.added.length || d.changed.length || d.removed ? 'changed' : 'same',
      lines: nowLines.length,
      added: d.added,
      changed: d.changed,
      removed: d.removed,
      was: d.was,      // { "<new line number>": "the line it replaced" }
      gone: d.gone,    // [{ after: <new line number>, lines: [removed lines] }]
    };
  }

  const gone = before.filter(f => !now.includes(f));
  const record = {
    stage: name,
    previous: prev,
    recordedAt: new Date().toISOString().slice(0, 19) + 'Z',
    files,
    removedFiles: gone,
    // A driver from an earlier stage that this stage's change stops applying to is
    // named here, with its reason. The builder writes retired-drivers.tsv in the stage
    // root (one row: "u01/oracle<TAB>why"); it is folded in here because the skill
    // requires the reason to live in the DIFF RECORD, not in a loose file beside it.
    retiredDrivers: retiredFor(dir),
    lab: labFiles(dir),
  };
  fs.writeFileSync(path.join(dir, 'DIFF.json'), JSON.stringify(record, null, 1) + '\n');
  fs.writeFileSync(path.join(dir, 'DIFF.md'), asMarkdown(record));

  const n = Object.values(files);
  return `${name}: ${n.filter(f => f.status === 'new').length} new, `
    + `${n.filter(f => f.status === 'changed').length} changed, `
    + `${n.filter(f => f.status === 'same').length} unchanged, `
    + `${gone.length} removed, ${record.lab.length} lab files`;
}

function asMarkdown(r) {
  const rows = Object.entries(r.files).map(([f, d]) => {
    const marks = d.status === 'new' ? `${d.lines} lines, all new`
      : d.status === 'same' ? 'unchanged'
        : `+${d.added.length} added, ~${d.changed.length} changed, -${d.removed} removed`;
    return `| \`${f}\` | ${d.status} | ${marks} |`;
  });
  return `# ${r.stage} — what changed since ${r.previous || 'nothing (this is the first stage)'}

Recorded by \`node ../record-diff.js\` at ${r.recordedAt}. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
${rows.join('\n')}

${(r.retiredDrivers || []).length
      ? `**Drivers from an earlier stage that stop applying here:**\n\n`
        + r.retiredDrivers.map(d => `- \`${d.driver}\` — ${d.reason}`).join('\n')
        + '\n'
      : ''}
${r.removedFiles.length
      ? `**Removed since the previous stage:** ${r.removedFiles.map(f => '`' + f + '`').join(', ')}`
      : '**No file was removed.** Nothing present at the previous stage is missing here.'}

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

${r.lab.map(f => '- `' + f + '`').join('\n') || '- (none)'}
`;
}

function main() {
  const stages = stageNames();
  const only = process.argv[2];
  const lines = [];
  stages.forEach((s, i) => {
    if (only && !s.startsWith(only)) return;
    lines.push(recordOne(stages, i));
  });
  console.log(lines.join('\n'));
}

main();
