#!/usr/bin/env node
// After the last unit (BRIEF.md, "Running a unit"): add, to the prep column of every card in
// D:/LLD-trial/VARIANT-DECK.md, where the cache spine places it. The placement is read from
// plan/PLAN.md section 8, never typed. Safe to run again: a card already carrying "spine:" is left.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const plan = fs.readFileSync(path.join(ROOT, 'plan', 'PLAN.md'), 'utf8');
const s8 = plan.slice(plan.indexOf('## 8. The variant cards'), plan.indexOf('## 9.'));
const placed = {};
for (const line of s8.split('\n')) {
  const m = /^\| ((?:C|G)\d\d(?:, G\d\d)?) [^|]*\| ([^|]+) \| ([^|]+) \|/.exec(line);
  if (!m) continue;
  for (const id of m[1].split(', ')) placed[id] = (m[2].trim() + ', ' + m[3].trim()).replace(/`/g, '');
}
const deckPath = path.resolve(ROOT, '..', 'VARIANT-DECK.md');
const lines = fs.readFileSync(deckPath, 'utf8').split('\n');
let n = 0;
for (let i = 0; i < lines.length; i++) {
  const m = /^\| ((?:C|G)\d\d) \|/.exec(lines[i]);
  if (!m || !placed[m[1]] || /spine:/.test(lines[i])) continue;
  const cells = lines[i].replace(/\|\s*$/, '').split(' | ');
  cells[cells.length - 1] = cells[cells.length - 1].trimEnd() + '; spine: ' + placed[m[1]];
  lines[i] = cells.join(' | ') + ' |';
  n++;
}
const log = '| 2026-10-03 | prep column: where the cache spine (`D:/LLD-trial/cache-spine`) places each card, after its last unit was built ("spine: built uNN", "card rep uNN", ...) | `cache-spine/plan/PLAN.md` section 8, by `cache-spine/plan/update-variant-deck.js` |';
const at = lines.findIndex(l => l.startsWith('## Drill log'));
if (at > 0 && !lines.some(l => l.includes('update-variant-deck.js'))) {
  let k = at - 1;
  while (k > 0 && lines[k].trim() === '') k--;
  lines.splice(k + 1, 0, log);
}
fs.writeFileSync(deckPath, lines.join('\n'));
console.log(n + ' cards given a spine placement; ' + Object.keys(placed).length + ' placements read from PLAN.md section 8');
