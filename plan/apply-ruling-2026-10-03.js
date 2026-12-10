// Applies the learner's ruling of 2026-10-03: unit one is the SIMPLE cache, grown from a plain map;
// the eviction seam is extracted in unit two; each hook arrives with the stage that needs it.
// All-or-nothing per file: throws before writing if an anchor is missing.
const fs = require('fs');
const R = 'D:/LLD-trial/cache-spine/';
function edit(file, pairs) {
  let s = fs.readFileSync(R + file, 'utf8');
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ' anchor missing: ' + a.slice(0, 60)); s = s.split(a).join(b); }
  fs.writeFileSync(R + file, s);
  console.log('edited ' + file);
}

edit('prep/setup/make-plan.js', [
  ["'LRU in O(1): a map to nodes and a list; the eviction seam; the entry as a class; capacity refused at zero; a miss that is not a value; the first two invariants and the oracle'",
   "'grown step by step: a plain map; a capacity, so something must leave; the order of use in a simple list and its O(n) move, measured; a doubly linked list with the map pointing at its nodes, where link and unlink arrive as the fix; touch as the two together; the sentinel; the entry as a class; capacity refused at zero; a miss that is not a value; the first two invariants and the oracle. ONE class holds the map and the list: no seam yet'"],
  ["'LFU written in; FIFO and CLOCK plugged in; a rule chosen by name in the builder; a rule switched on a live cache; the other rules as links'",
   "'the eviction seam EXTRACTED from the working cache, shown as the recorded diff (the honest cost of the change); each hook arriving with the rule that needs it; LFU written in; FIFO and CLOCK plugged in; a rule chosen by name in the builder; a rule switched on a live cache; the other rules as links'"],
  ["'per-entry TTL and expire-after-access; the lazy check on a read;", "'per-entry TTL and expire-after-access; the rule told that an entry left for a reason it did not choose (the remove hook arrives here); the lazy check on a read;"],
  ["'a weigher; evict until under budget; the oversized value;", "'a weigher; evict until under budget; the rule asked for its candidates coldest-first, several at a time (this arrives here); the oversized value;"],
  ["'Write an LRU cache with a rule seam from an empty file in forty minutes, saying the complexity before each method'",
   "'Write an LRU cache from an empty file in forty minutes, growing it from a plain map, saying the complexity before each method'"],
  ["'Add a new eviction rule as one file, and change the rule of a running cache'",
   "'Extract the eviction rule behind a seam from a working cache, add a new rule as one file, and change the rule of a running cache'"],
  ["['1 eviction rule', 'strategies/EvictionPolicy: insert, read, write, remove, candidates cold-first', 'stage-01-core (u01)',",
   "['1 eviction rule', 'strategies/EvictionPolicy, extracted in stage 2 with insert, read, write and a victim; remove added in stage 3; candidates cold-first in stage 6', 'stage-02-rules (u02)',"],
  ["['u01', 'none yet', 'I1 index = rule. I2 size at most capacity',", "['u01', 'none yet', 'I1 the map and the list hold the same keys. I2 size at most capacity',"],
  ["['u02', 'a switch against the order already held', 'I1 holds across a switch',", "['u02', 'the extraction against the core demo (it must print the same); a switch against the order already held', 'I1 becomes index = rule, and holds across a switch',"],
  ["['V1.01', '1 eviction rule', 'LRU', 'BUILT', 'u01', 'the opening'],", "['V1.01', '1 eviction rule', 'LRU', 'BUILT', 'u01', 'the opening; inside the one class until u02 extracts it'],\n  ['V1.00', '1 eviction rule', 'the seam itself, extracted from the working cache', 'BUILT', 'u02', 'ruling 2026-10-03'],"],
]);

edit('CORRECTIONS.md', [
  ['touch as the two together; the sentinel; then the seam\nand the six files.', 'touch as the two together; the sentinel; then the finished\nfiles. The seam is NOT in unit one: unit two extracts it from the working cache, as a recorded diff.\nEach hook arrives with the stage that needs it (remove in stage 3, candidates in stage 6).'],
]);

edit('BRIEF.md', [
  ['8. Exceptions, recorded:', '8. Hooks arrive with their need (ruling 2026-10-03). Unit one is ONE class with a map and a list, no\n   seam. Unit two extracts the eviction seam from that working cache and shows the diff. The rule is\n   told of a removal from stage 3 (expiry is the first exit it did not choose) and asked for several\n   candidates from stage 6. Decide-then-mutate and the one funnel arrive in stages 6 and 5, each\n   with the run that needs it; `plan/PLAN.md` section 2 is where the design ENDS UP, not where\n   unit one starts.\n9. Exceptions, recorded:'],
]);

edit('plan/PLAN.md', [
  ['**So: 23 units, 1,523 minutes', '**AMENDED 2026-10-03 (the learner, after reading unit one: "why touch unlink initially? why not add\nthem later with explanation, on top of a simple cache").** Nothing is shown finished first\n(`BRIEF.md`, `CORRECTIONS.md` T8). Unit one is the SIMPLE cache, grown: a plain map; a capacity; the\norder in a simple list with its O(n) move measured; then a doubly linked list, where link and unlink\narrive as the fix. One class, no seam. Unit two EXTRACTS the eviction seam from that working cache\nas a recorded diff, then plugs in the other rules. Later hooks arrive with their need: the rule is\ntold of a removal in stage 3, asked for several candidates in stage 6; the one funnel is stage 5;\ndecide-then-mutate is stage 6. Sections 2 and 7 describe where the design ends up. Where the rows of\nsection 3 say the seam is in unit one, this paragraph and `prep/plan/*.tsv` are right. The first\nbuild of unit one is kept in `prep/_superseded/u01-first-build/`. Units, order and cost are unchanged\n(the rebuild adds about $7, 0.3% of a week).\n\n**So: 23 units, 1,523 minutes'],
]);
