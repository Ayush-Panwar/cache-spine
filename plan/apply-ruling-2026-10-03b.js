#!/usr/bin/env node
// Applies the learner's ruling of 2026-10-03 ("do the recommended and continue"): the design in
// design/ and the rewritten plan sections 3 and 3b are approved. Run once, from the prep's root.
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

// ---- units.tsv: what each stage unit teaches, from design/STAGES.md
const teach = {
  u01: "grown step by step: a plain map; a capacity, so something must leave; the order of use in a simple list and its O(n) move, measured; then Node (key, value, prev, next), NodeList around one sentinel, where addFirst and unlink arrive as the fix, and Cache holding the map and the list; put in its final order (evict if new and full, then update or insert); capacity refused below 1; a miss that is not a value; the first two invariants, the oracle, and the run against a LinkedHashMap model. Three product files, no seam yet",
  u02: "the eviction seam EXTRACTED from the working cache, shown as the recorded diff (the one reshape of the tower: Cache.list becomes Cache.policy); EvictionPolicy handed the NODE, its four methods in their final form (onInsert, onAccess, onRemove, coldFirst), each with its need in this stage; LruPolicy takes the NodeList; LFU, FIFO, CLOCK; a rule by name (Policies.byName); a rule switched on a live cache; the other rules as links",
  u03: "Node.ttl and Node.expiresAt; an injected Clock; put(k, v, ttl); find, where an expired entry leaves and counts as absent; a heap of deadlines purged at the start of a write; sweep by a call; ExpiryPolicy (after write, after access); the third constructor argument, so the builder arrives; expiry against the rule and against LFU counts",
  u04: "one lock inside the cache, around every public body with the lines inside untouched; the write path as private write(fresh), the node built before the lock; atomic putIfAbsent, replace and compute; the sweeper as a thread over the real cache; which rules need the lock on a read; why a read-write lock is wrong here; striping run as a branch",
  u05: "one funnel, exit(node, cause), for every way an entry leaves, replacing the hand-written removals; removal causes; events queued under the lock and told after it; statistics that add up; remove, peek, containsKey, clear",
  u06: "a weigher; Node.weight; selectVictims: decide, then mutate; the count as the same code with a weigher of 1; the oversized value; the update that grows; a refused put changes nothing; the store-then-weigh defect shown failing",
  u07: "a loader; one load in flight per key, joined in the same hold of the lock that saw the miss; a load that fails; an absence remembered; a load overtaken by a write; a loaded value that cannot be kept",
  u08: "a store behind; a queue of writes filled in the cache's own order and emptied by one flusher; write-through and write-behind as when the queue is emptied; a dirty entry leaving forces the flush; a write the store refuses; two writers in two orders as the wrong version; invalidate and invalidateAll",
  u09: "a graph between entries; a cycle refused at add; the order of the affected keys by Kahn's algorithm; a change drops its dependents or recomputes them after the lock, each after what it depends on; an exit takes its dependents with it",
  u10: "the rule asked protects(node), as a default method; a rule around a rule (PolicyWrapper); skip a victim with live dependents; the victim with the least impact, ties by the rule; a put refused when nothing may leave",
  u11: "each level a whole cache from the same builder; read top-down and promote; a full level hands its victim down; a new level when the last is full; delete everywhere; the loader, the dependencies and the outside listener kept once above the levels; statistics per level over the last N operations",
  u12: "the rule asked admit(key, victims), as a default method; pinning; TinyLFU admission with a small count-min sketch; a heavy newcomer against the sum of its victims; pinned bytes against the budget; both orders of the two wrappers give the same result, and the wrapper that picks its own victim as the wrong version",
  u13: "the builder refusing a configuration that means nothing; the whole put, get and remove sequences drawn once; a cache manager of named caches; the command loop as a table of handlers; the cost of every change from the recorded diffs; more than one machine, spoken",
  u21: "BEGIN, COMMIT, ROLLBACK per session; a stack of write layers; read your own writes; others see them after COMMIT; one write-set applied whole under the one lock (applyAll); a version check at commit, first commit wins; merge-into-parent and commit-all as two commit rules",
  u22: "applyAll returns what it overwrote, as a write-set: undo is applying that; two piles; a new write clears redo; undo of a TTL set, of a delete, of a whole transaction as one step; an undo refused when someone else changed the key",
  u23: "one checksummed log record for every change, a transaction as one record; a snapshot written beside the old one and renamed, then a new log; replay on start; a crash forced mid-record; a torn last record cut off; replay that is safe to repeat",
};
const rows = fs.readFileSync('prep/plan/units.tsv', 'utf8').split('\n').map(l => {
  const c = l.split('\t');
  if (teach[c[0]]) c[6] = teach[c[0]];
  return c.join('\t');
});
fs.writeFileSync('prep/plan/units.tsv', rows.join('\n'));

// ---- combos.tsv: derived from the approved table in plan/PLAN.md, never typed
const plan = fs.readFileSync('plan/PLAN.md', 'utf8');
const out = ['unit\tthe earlier concerns this stage is forced against\tinvariants added to the sheet\tthe absorb rep'];
for (const l of plan.split('\n')) {
  const m = /^\| (u\d\d) \| `stage-/.exec(l);
  if (!m) continue;
  const c = l.split(' | ');
  out.push([m[1], c[4], c[5], c[6]].join('\t'));
}
if (out.length !== 17) throw new Error('combos rows ' + out.length);
fs.writeFileSync('prep/plan/combos.tsv', out.join('\n') + '\n');

// ---- seams.tsv and values.tsv: the rows the design changed
patch('prep/plan/seams.tsv', [
  ['strategies/EvictionPolicy, extracted in stage 2 with insert, read, write and a victim; remove added in stage 3; candidates cold-first in stage 6',
    'strategies/EvictionPolicy, extracted in stage 2 and handed the node, with onInsert, onAccess, onRemove and coldFirst in their final form; protects (stage 10) and admit (stage 12) arrive as default methods'],
  ["2 rule wrappers\tthe same interface, wrapping another rule\tstage-12-wrappers (u12)\t1 new file; the order is the builder's",
    '2 rule wrappers\tstrategies/PolicyWrapper: the same interface, wrapping another rule\tstage-10-depevict (u10); pinning and admission in stage-12-wrappers (u12)\t1 new file; the order of wrapping does not change the result'],
  ['models/DependencyGraph + strategies/DependentPolicy',
    'models/DependencyGraph; drop or recompute is a builder option; skip and least impact are wrappers on the rule'],
  ['11 the front\tservices/CacheBuilder, services/CacheManager, the entry files',
    '11 the front\tservices/CacheBuilder (from stage 3), services/CacheManager, services/CommandLoop, the entry files'],
  ['repository/Journal + repository/Snapshot', 'repository/Journal (the log and the snapshot) + repository/Codec'],
]);
patch('prep/plan/values.tsv', [
  ['V2.03\t2 rule wrappers\tthe order of wrapping\tBUILT\tu12\t',
    'V2.03\t2 rule wrappers\tthe order of wrapping\tBUILT\tu12\tboth orders give the same result here; the order-sensitive wrapper is the wrong version'],
]);

// ---- the documents: proposed becomes approved
patch('plan/PLAN.md', [
  ['**PROPOSED 2026-10-03 (the learner:',
    '**APPROVED 2026-10-03 ("do the recommended and continue"): the design, the rewritten sections 3 and 3b, and the five points of `design/DESIGN.md` section 9 as recommended.** Design first (the learner:'],
  ['Sections 3 and 3b are rewritten\nfrom the stages and wait for approval;', 'Sections 3 and 3b are rewritten\nfrom the stages;'],
  ['**REWRITTEN 2026-10-03 from `design/STAGES.md`. PROPOSED: not in force until the learner approves\nthe design (`design/DESIGN.md`) and this section.**',
    '**REWRITTEN 2026-10-03 from `design/STAGES.md`, and APPROVED the same day.**'],
  ['`bash prep/stage.sh` is extended, after approval, to print one\nmore WARN line when a product file differs from the target.',
    '`bash prep/stage.sh` prints a WARN line for every file that differs from\nthe target, is missing, or is extra.'],
]);
patch('design/DESIGN.md', [
  ['**Three things in here change something the plan or the BRIEF said. They need your ruling; they\nare listed in section 9.**',
    '**Approved 2026-10-03, with every point of section 9 as recommended.**'],
  ['## 9. What needs your ruling', '## 9. What was ruled (2026-10-03: "do the recommended"; each point stands as written)'],
  ['The only way to make this 0 is to have the seam in stage 1. Section 9 asks you which you want.',
    'The only way to make this 0 is to have the seam in stage 1. Ruled 2026-10-03: the reshape is kept.'],
]);
patch('design/STAGES.md', [
  ['`DESIGN.md` section 9 asks whether to keep it or to put the seam in stage 1.', 'Ruled 2026-10-03: kept.'],
]);
console.log('applied');
