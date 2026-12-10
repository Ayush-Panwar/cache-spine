#!/usr/bin/env node
// After a parallel run (chain-par.js): fold each prep/reports/<unit>.md into prep/REPORT.md in
// study order, copy each unit's minutes into prep/plan/units.tsv, and print what STATUS.md and
// NEXT-SESSION.md must say next. Units whose report is already in REPORT.md are skipped.
//
//   node prep/merge-reports.js [--dry-run]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const dry = process.argv.includes('--dry-run');
const tsvPath = path.join(ROOT, 'prep', 'plan', 'units.tsv');
const lines = fs.readFileSync(tsvPath, 'utf8').replace(/\r/g, '').split('\n');
const order = lines.slice(1).filter(Boolean).map(l => l.split('\t')[0]);
const reportPath = path.join(ROOT, 'prep', 'REPORT.md');
let report = fs.readFileSync(reportPath, 'utf8');
const dir = path.join(ROOT, 'prep', 'reports');
let merged = 0;
for (const u of order) {
  const f = path.join(dir, u + '.md');
  if (!fs.existsSync(f)) continue;
  const text = fs.readFileSync(f, 'utf8').trim();
  const head = /^## Unit [a-z-]+/m.exec(text);
  if (!head) { console.log(u + ': no "## Unit ..." heading; not merged'); continue; }
  if (new RegExp('^' + head[0] + '\\s*$', 'm').test(report)) { console.log(u + ': already in REPORT.md'); continue; }
  report = report.trimEnd() + '\n\n' + text + '\n';
  merged++;
  // minutes: "read 34 minutes", "rep 40", "34 + 40 minutes" are all accepted
  const m = /(\d+)\s*(?:min(?:utes)?)?\s*(?:read|reading)[^\n]*?(\d+)\s*(?:min(?:utes)?)?\s*(?:rep|rebuild)/i.exec(text)
    || /read(?:ing)?[^\d\n]{0,20}(\d+)[^\n]*?rep[^\d\n]{0,20}(\d+)/i.exec(text)
    || /(\d+)\s*\+\s*(\d+)\s*min/i.exec(text);
  if (m) {
    const i = lines.findIndex(l => l.split('\t')[0] === u);
    const c = lines[i].split('\t');
    c[3] = m[1]; c[4] = m[2]; c[5] = String(+m[1] + +m[2]);
    lines[i] = c.join('\t');
    console.log(u + ': merged; minutes ' + m[1] + ' + ' + m[2]);
  } else console.log(u + ': merged; minutes NOT found in the report, set them in units.tsv by hand');
}
if (!dry && merged) {
  fs.writeFileSync(reportPath, report);
  fs.writeFileSync(tsvPath, lines.join('\n'));
}
const done = order.filter(u => new RegExp('^## Unit ', 'm').test(report) && fs.existsSync(path.join(ROOT, 'prep', u + '.html')));
const next = order.find(u => !fs.existsSync(path.join(ROOT, 'prep', u + '.html')));
console.log((dry ? '(dry run) ' : '') + merged + ' report(s) merged. Pages built: ' + done.join(' ') + '. First unit with no page: ' + (next || 'none'));
