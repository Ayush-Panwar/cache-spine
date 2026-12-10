#!/usr/bin/env node
// One-off, 2026-10-03: bring the documents in line with the tower after the width fix and the
// move of NodeList's counter to stage 2. Run once from the prep's root.
'use strict';
const fs = require('fs');
function patch(file, pairs) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [a, b] of pairs) {
    if (!s.includes(a)) throw new Error(file + ' missing: ' + a.slice(0, 70));
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(file, s);
}
patch('design/DESIGN.md', [
  ['(72 Java files; the product is 54 files, 3,177\nlines)', '(72 Java files; the product is 54 files, 3,645\nlines, none wider than 84 columns)'],
  ['As a class, the list is typed once and never changes: stage 1\'s `NodeList` is in `final/` unchanged, used by four rules.',
    'As a class, the list is typed once: stage 2 adds a counter (`size`, `isEmpty`, for LFU and CLOCK), and from then on `NodeList` is unchanged to the end, used by four rules.'],
]);
patch('design/STAGES.md', [
  ['list around one sentinel: `addFirst`, `unlink`, `moveToFront`, `last`, `hotter`, `coldFirst`).',
    'list around one sentinel: `addFirst`, `unlink`, `moveToFront`, `last`, `hotter`, `coldFirst`;\nno counter yet, nothing in stage 1 asks the list its size).'],
  ['`setPolicy`), `Node` (`freq`, `referenced`).',
    '`setPolicy`), `Node` (`freq`, `referenced`), `NodeList` (a counter, `size`, `isEmpty`: LFU asks whether\na count\'s list is empty, CLOCK how long the ring is).'],
]);
patch('plan/PLAN.md', [
  ['| 6 new, 2 changed. **The one reshape: `Cache.list` becomes `Cache.policy`** |',
    '| 6 new, 3 changed. **The one reshape: `Cache.list` becomes `Cache.policy`** |'],
]);
console.log('documents updated');
