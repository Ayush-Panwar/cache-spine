'use strict';
// The grader of unit fourteen's written rep: the receipts of your defence, from memory.
//
//   node prep/drills/u14/grade.js                 grades prep/drills/u14/my/defence.txt
//   node prep/drills/u14/grade.js <a sheet>       grades that file
//
// A sheet is blocks separated by an empty line. Two kinds:
//
//   decision: the lock is inside the cache        what you decided, in your words
//   file: services/Cache.java                     the file that carries it
//   name: putIfAbsent                             a name in that file you would point at
//   stage: 4                                      the stage whose diff brought that name in
//   lost: a wrapper class around the cache        the alternative, and it lost
//
//   weak: the journal is written under the lock   a weak point you own
//   file: services/Cache.java
//   name: journal.set
//
// Each line is checked against the code in prep/code/stages, never against a list of
// expected answers: the file must exist in the last stage, the name must be in it, and
// the stage you give must be the first stage whose copy of that file has the name.
// To pass: six decisions that check, among them the lock, the one way out and
// decide-then-mutate, and three weak points that check.
//
// run-all.sh records two runs of this program: runs/grade-reference.txt (the model
// sheet) and runs/grade-wrong.txt (a sheet with the mistakes most people make).

const fs = require('fs');
const path = require('path');

const STAGES = path.resolve(__dirname, '..', '..', 'code', 'stages');
const stages = fs.readdirSync(STAGES).filter(d => /^stage-\d\d-/.test(d)).sort();
const FINAL = stages[stages.length - 1];
const NEED_DECISIONS = 6;
const NEED_WEAK = 3;
const MUST = [
  ['the lock', /\block\b|thread/i],
  ['the one way out', /funnel|exit|way out|leav/i],
  ['decide, then mutate', /decide|mutat|refus|victim/i],
];

const sheet = path.resolve(process.argv[2] || path.join(__dirname, 'my', 'defence.txt'));
if (!fs.existsSync(sheet)) {
  console.log(`no sheet at ${sheet}; make one with: bash prep/drills/u14/start.sh`);
  console.log('VERDICT: FAIL  nothing to grade');
  process.exit(0);
}

const read = (stage, file) => {
  const f = path.join(STAGES, stage, file);
  return fs.existsSync(f) && fs.statSync(f).isFile()
    ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n') : null;
};
const has = (lines, name) => {
  const wordy = /^\w+$/.test(name);
  const re = wordy ? new RegExp('\\b' + name + '\\b') : null;
  return lines.findIndex(l => (wordy ? re.test(l) : l.includes(name))) + 1;
};

const blocks = fs.readFileSync(sheet, 'utf8').replace(/\r\n/g, '\n')
  .split(/\n\s*\n/)
  .map(b => {
    const o = {};
    for (const l of b.split('\n')) {
      if (/^\s*#/.test(l)) continue;
      const m = /^\s*(decision|weak|file|name|stage|lost)\s*:\s*(.*?)\s*$/.exec(l);
      if (m && m[2]) o[m[1]] = m[2];
    }
    return o;
  })
  .filter(o => o.decision || o.weak);

let goodDecisions = 0, goodWeak = 0;
const covered = new Set();
const seen = new Set();

for (const b of blocks) {
  const kind = b.decision ? 'decision' : 'weak';
  const title = b.decision || b.weak;
  const wrong = [];
  let cite = '';
  const lines = b.file ? read(FINAL, b.file) : null;
  if (!b.file) wrong.push('no file');
  else if (!lines) wrong.push(`there is no ${b.file} in the last stage`);
  if (!b.name) wrong.push('no name to point at');
  if (lines && b.name) {
    const at = has(lines, b.name);
    if (!at) wrong.push(`"${b.name}" is not in ${b.file}`);
    else {
      cite = `${b.file}:${at}`;
      if (seen.has(kind + cite)) wrong.push(`${cite} was already used by another block`);
      seen.add(kind + cite);
    }
  }
  if (kind === 'decision') {
    if (!b.stage || !/^\d+$/.test(b.stage)) wrong.push('no stage number');
    else if (lines && b.name && cite) {
      const born = stages.find(s => {
        const ls = read(s, b.file);
        return ls && has(ls, b.name) > 0;
      });
      const n = +born.slice(6, 8);
      if (n !== +b.stage) {
        wrong.push(`stage ${+b.stage} is not the stage whose diff brought "${b.name}" into`
          + ` ${path.basename(b.file)}`);
      } else {
        const d = JSON.parse(fs.readFileSync(path.join(STAGES, born, 'DIFF.json'), 'utf8'))
          .files[b.file];
        cite += `, in the diff of stage ${n} (${d.status === 'new' ? 'a new file' : 'added'})`;
      }
    }
    if (!b.lost || b.lost.split(/\s+/).length < 2) {
      wrong.push('no alternative that lost (two words at least)');
    }
  }
  if (wrong.length) {
    console.log(`  wrong   ${kind}: ${title}`);
    for (const w of wrong) console.log(`            ${w}`);
    continue;
  }
  console.log(`  passed  ${kind}: ${title}`);
  console.log(`            ${cite}`);
  if (kind === 'weak') goodWeak++;
  else {
    goodDecisions++;
    for (const [what, re] of MUST) if (re.test(title)) covered.add(what);
  }
}

const missing = MUST.map(m => m[0]).filter(w => !covered.has(w));
console.log('');
console.log(`  decisions that check: ${goodDecisions} (${NEED_DECISIONS} needed)`);
console.log(`  weak points that check: ${goodWeak} (${NEED_WEAK} needed)`);
console.log(`  of the three that carry the design, missing: ${missing.length
  ? missing.join('; ') : 'none'}`);
const pass = goodDecisions >= NEED_DECISIONS && goodWeak >= NEED_WEAK && !missing.length;
console.log(`VERDICT: ${pass ? 'PASS' : 'FAIL'}  ${goodDecisions} decisions and ${goodWeak}`
  + ` weak points with a receipt, of ${blocks.length} blocks on the sheet`);
