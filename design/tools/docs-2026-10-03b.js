#!/usr/bin/env node
// One-off, 2026-10-03: correct three statements in the design documents that the units found
// inaccurate, and add the last design points to FOLLOW-UPS.md. Run once from the prep's root.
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
  // u14: Cache is 1,099 lines after the lines were wrapped to 84 columns
  ['| `Cache` is one class of about 950 lines |', '| `Cache` is one class of about 1,100 lines (1,099 in `final/`, comments included) |'],
  // u14: a refused put does clear expired entries first
  ['Everything that can say no says it before anything changes. A refused put returns with the cache exactly as it was; the oracle compares the two audits on every refusal.',
    'Everything that can say no says it before any LIVE entry changes. A refused put returns with every live entry as it was; entries already expired may have been cleared in step 4 (they were dead already). The oracle compares the live entries of the two audits on every refusal.'],
]);
patch('design/STAGES.md', [
  ['Oracle: the restart run, I27. Rewritten: 0 lines.',
    'Oracle: the restart run, I27. Rewritten: 0 lines by the count above, which ignores indentation; the\nloop of `applyAll` moves one level deeper inside the new `try`/`finally` (the recorded diff, which does\nnot ignore indentation, shows it as changed lines).'],
]);
patch('design/FOLLOW-UPS.md', [
  ['| 10 | u09 report | `DependencyGraph.hasDependents` arrives in stage 9 but is first called in stage 10 (T8) | move it to stage 10 with a tag |',
    '| 10 | u09 report | `DependencyGraph.hasDependents` arrives in stage 9 but is first called in stage 10 (T8) | move it to stage 10 with a tag |\n' +
    '| 11 | u12 report, run | `setPolicy` empties the admission sketch: `wrap` builds a new `TinyLfuPolicy`, so right after a change of rule a key asked for once beats an entry read five times | the cache owns the sketch and hands it to the wrapper; stage 12 on; u12\'s page |\n' +
    '| 12 | u09, u10, u07 reports | run outputs of 104 to 119 columns (`DependMain`, `DepEvictMain`, `LoadingMain`, `BytesMain`); a run box holds 96 | the demos\' text; their recordings in later stages; u06, u07, u09, u10 pages quote them |\n' +
    '| 13 | u16 report | the variant deck calls push / pull "a disguised LRU"; `DESIGN.md` section 5 lands it as FIFO (ids always increase, nothing is read back to make it hot) | the deck\'s card text, or section 5 |\n' +
    '| 14 | u23 report | I28 (a record is in the log before its change is visible) is not checked by the oracle; u23 forced one run of its own | an oracle check in the restart run |\n' +
    '| 15 | u21 report | a transaction applied to a cache WITH a capacity can be refused part-way (no room for its second write) and throws after the first is applied: all-or-nothing holds only with no capacity, which is the key-value track\'s setting | owned and said; a fix pre-computes the room for the whole set |'],
  ['Fixed already, not in the tower:', 'Fixed already in the documents (2026-10-03): `DESIGN.md` on the size of `Cache` and on what a refused\nput leaves; `STAGES.md` on stage 16\'s re-indented lines.\n\nFixed already, not in the tower:'],
]);
console.log('documents corrected; follow-ups now 15');
