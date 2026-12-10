// setup/make-plan.js: writes prep/plan/*.tsv from plan/PLAN.md's decisions (run at setup).
//   node prep/setup/make-plan.js
// Rows are in STUDY order. u20 was cut at Stop 1 (2026-10-02); its id stays unused.
const fs = require('fs');
const path = require('path');
const OUT = path.resolve(__dirname, '..', 'plan');
fs.mkdirSync(OUT, { recursive: true });
const tsv = (name, head, rows) => {
  for (const r of rows) if (r.length !== head.length) throw new Error(name + ': bad row ' + r[0]);
  fs.writeFileSync(path.join(OUT, name), [head, ...rows].map(r => r.join('\t')).join('\n') + '\n');
  console.log(name + ': ' + rows.length + ' rows');
};

// ------------------------------------------------------------------ units
// id, title, stage, read, rep, teaches
const U = [
  ['u01', 'The core, from a blank file, in forty minutes', 'stage-01-core', 22, 40, 'grown step by step: a plain map; a capacity, so something must leave; the order of use in a simple list and its O(n) move, measured; a doubly linked list with the map pointing at its nodes, where link and unlink arrive as the fix; touch as the two together; the sentinel; the entry as a class; capacity refused at zero; a miss that is not a value; the first two invariants and the oracle. ONE class holds the map and the list: no seam yet'],
  ['u02', 'One seam, many rules, and a rule changed while it runs', 'stage-02-rules', 24, 25, 'the eviction seam EXTRACTED from the working cache, shown as the recorded diff (the honest cost of the change); each hook arriving with the rule that needs it; LFU written in; FIFO and CLOCK plugged in; a rule chosen by name in the builder; a rule switched on a live cache; the other rules as links'],
  ['u03', 'Entries that expire, on the same cache', 'stage-03-expiry', 28, 30, 'per-entry TTL and expire-after-access; the rule told that an entry left for a reason it did not choose (the remove hook arrives here); the lazy check on a read; a heap of deadlines purged on a write; sweep by a call; an injected clock; expiry against the rule and against LFU counts'],
  ['u04', 'Thread-safe by default, from here on', 'stage-04-threads', 30, 30, 'one lock inside the cache; atomic putIfAbsent, replace and compute; the sweeper as a thread over the real cache; which rules need a lock on a read; why a read-write lock is wrong here; striping run as a branch'],
  ['u05', 'Every exit told once', 'stage-05-exits', 26, 25, 'one funnel for every way an entry leaves; removal causes; a listener called after the lock; statistics that add up; remove, peek, containsKey, clear'],
  ['u06', 'A budget in bytes, and a put that changes nothing when refused', 'stage-06-bytes', 24, 25, 'a weigher; evict until under budget; the rule asked for its candidates coldest-first, several at a time (this arrives here); the oversized value; the update that grows; decide then mutate; the store-then-weigh defect shown failing'],
  ['u07', 'A get that loads', 'stage-07-loading', 28, 35, 'a loader; one load in flight per key; a load that fails; an absence remembered; a load overtaken by a write; a loaded value that cannot be kept'],
  ['u08', 'The store behind the cache', 'stage-08-store', 28, 35, 'read-through over a store; write-through and write-behind as configuration; a dirty entry that must not leave unflushed; two writers in two orders; invalidate and invalidateAll'],
  ['u09', 'Entries that depend on each other: cycles and order', 'stage-09-depend', 30, 35, 'a graph between entries; a cycle refused at add; a topological order of the affected keys by Kahn\'s algorithm; recompute parents before children, or drop'],
  ['u10', 'Eviction that knows the graph', 'stage-10-depevict', 26, 30, 'skip a victim with live dependents, or cascade; the victim with the least recomputation impact; a cache where every key is protected'],
  ['u11', 'Levels: L1, L2, and as many as it takes', 'stage-11-levels', 28, 40, 'each level a whole cache; read top-down and promote; a full level demotes its victim; a new level when the last is full; delete everywhere; statistics per level over the last N operations'],
  ['u12', 'Wrappers on the rule, and why their order matters', 'stage-12-wrappers', 24, 30, 'pinning; TinyLFU admission with a small count-min sketch; admission against weight; pinned bytes against the budget; Pinning(TinyLFU(LRU)) against TinyLFU(Pinning(LRU))'],
  ['u13', 'The assembly: one builder, one sequence, one front', 'stage-13-assembly', 30, 35, 'the builder\'s stated order; the whole put and get sequence drawn once; a cache manager of named caches; the command loop; the cost of every change from the recorded diffs; more than one machine, spoken'],
  ['u21', 'Transactions, and transactions inside transactions', 'stage-14-transact', 32, 40, 'BEGIN, COMMIT, ROLLBACK per session; a stack of write layers; read your own writes; others see them after COMMIT; one lock for the write-set; a version check at commit; merge-into-parent and commit-all'],
  ['u22', 'Undo and redo', 'stage-15-undo', 26, 35, 'each change as a command with its inverse; two stacks; a new write clears redo; undo of a TTL set, of a delete, of a whole transaction'],
  ['u23', 'Surviving a restart', 'stage-16-durable', 30, 40, 'a log record for every committed change; a snapshot that truncates the log; replay on start; a crash forced mid-write; a torn last record; replay that is safe to repeat'],
  ['u14', 'The stack, defended', '-', 25, 20, 'why the lock is inside, why one funnel, why decide then mutate; the weak seams owned; each claim with a file, a line and a recorded diff'],
  ['u15', 'Cards I: a new operation on the running stack', '-', 15, 85, 'prefix scan; a value index; a value as of a time; the n-th item; a key that is a query; sub-keys; a seam for where values live'],
  ['u16', 'Cards II: a cache in disguise, and expiry with no capacity', '-', 12, 60, 'push and pull; the first user seen once; an expiring set and counter; writing the tests'],
  ['u17', 'Round: the core, cold, with a twist', '-', 10, 45, 'forty minutes from a blank file behind a disguised opening; "now LFU" at minute thirty'],
  ['u18', 'Round: the ladder, one part at a time', '-', 10, 75, 'get, set, delete; prefix scan; TTL and as-of; undo and redo; earlier parts\' tests re-run'],
  ['u19', 'Round: an LRU cache that maintains dependencies', '-', 10, 60, 'the one-line prompt, cold; the questions that must be asked; cycle, order, eviction'],
  ['u24', 'Round: the key-value store brief, two hours, handed over', '-', 10, 120, 'the brief as it was given: TTL, transactions, concurrency, durability, a command line; package, driver, tests, README'],
];
tsv('units.tsv', ['unit', 'title', 'stage', 'read_min', 'rep_min', 'total_min', 'teaches'],
  U.map(([id, title, stage, read, rep, teaches]) => [id, title, stage, read, rep, read + rep, teaches]));

// ------------------------------------------------------------------ capabilities (K ids; C ids are the cards)
const K = [
  ['K01', 'Write an LRU cache from an empty file in forty minutes, growing it from a plain map, saying the complexity before each method', '-', 'u01', 'u01, u17', 'the rebuild oracle from an empty folder'],
  ['K02', 'Extract the eviction rule behind a seam from a working cache, add a new rule as one file, and change the rule of a running cache', 'K01', 'u02', 'u02, u17', 'the stage oracle; the absorb rep'],
  ['K03', 'Add expiry to the same cache so that no expired entry is returned, promoted or counted', 'K01, K02', 'u03', 'u03, u18', 'invariants I3 and I4 under the oracle'],
  ['K04', 'Make the cache safe for threads with one lock inside it, and say which reads need the lock', 'K03', 'u04', 'u04, u18', 'the threaded oracle; the forced interleavings'],
  ['K05', 'Route every exit through one place, tell a listener after the lock, and keep counters that add up', 'K04', 'u05', 'u05', 'invariants I7 and I8'],
  ['K06', 'Bound the cache in bytes so a refused put changes nothing', 'K05', 'u06', 'u06', 'invariant I9, with a refusing rule'],
  ['K07', 'Load on a miss with one load per key, and decide what a failed or overtaken load leaves behind', 'K04, K06', 'u07', 'u07', 'invariants I10 and I11'],
  ['K08', 'Put a store behind the cache with a write policy chosen by configuration', 'K07', 'u08', 'u08', 'invariants I12 and I13'],
  ['K09', 'Keep dependencies between entries: refuse a cycle, order the affected keys, recompute parents first', 'K05, K07', 'u09', 'u09, u19', 'invariants I14 and I15; the cold round'],
  ['K10', 'Evict with the graph in view: skip, cascade, or take the least impact', 'K09, K06', 'u10', 'u10, u19', 'invariants I16 and I17'],
  ['K11', 'Stack whole caches as levels with promotion, demotion and per-level statistics', 'K05, K08', 'u11', 'u11', 'invariants I18 and I19'],
  ['K12', 'Wrap a rule with pinning and admission, and predict what the order of wrapping changes', 'K06, K10', 'u12', 'u12', 'invariants I20 and I21; the predicted trace'],
  ['K13', 'Assemble the whole stack in a stated order and walk put and get step by step with the reason for each', 'K01-K12', 'u13', 'u13, u14', 'every invariant at once; the spoken walk'],
  ['K14', 'Add transactions with nesting on the same core', 'K13', 'u21', 'u21, u24', 'invariants I22 to I24'],
  ['K15', 'Add undo and redo that survive expiry and transactions', 'K14', 'u22', 'u22, u18', 'invariants I25 and I26'],
  ['K16', 'Make the store survive a restart with a log, a snapshot and replay', 'K14, K15', 'u23', 'u23, u24', 'invariants I27 and I28; the crash at a random operation'],
  ['K17', 'Defend the design aloud with receipts, and own its weak seams', 'K13, K16', 'u14', 'u14', 'the spoken rubric'],
  ['K18', 'Absorb a new operation into the running stack in ten to fifteen minutes', 'K13', 'u15', 'u15', 'one grader per card'],
  ['K19', 'Recognise a cache in disguise and an expiry-only structure, and write the tests when asked', 'K13', 'u16', 'u16', 'one grader per card'],
  ['K20', 'Take the core cold behind a disguised opening and absorb a twist', 'K01, K02', 'u17', 'u17', 'the oracle and the spoken rubric'],
  ['K21', 'Carry a design through a ladder of parts without a rewrite', 'K13, K15', 'u18', 'u18', 'one oracle per part'],
  ['K22', 'Answer the one-line dependency prompt cold, asking the hidden questions first', 'K09, K10', 'u19', 'u19', 'the oracle and the questions rubric'],
  ['K23', 'Hand over a working key-value store from a full brief in two hours', 'K14-K16', 'u24', 'u24', 'an oracle per requirement line; the hand-over list'],
];
tsv('capabilities.tsv', ['id', 'capability: what the learner can DO afterwards', 'depends on', 'taught in', 'practised in', 'what tests it'], K);

// ------------------------------------------------------------------ values
const V = [
  ['V1.01', '1 eviction rule', 'LRU', 'BUILT', 'u01', 'the opening; inside the one class until u02 extracts it'],
  ['V1.00', '1 eviction rule', 'the seam itself, extracted from the working cache', 'BUILT', 'u02', 'ruling 2026-10-03'],
  ['V1.02', '1 eviction rule', 'LFU with an LRU tie-break', 'BUILT', 'u02', 'the rank-1 pivot'],
  ['V1.03', '1 eviction rule', 'FIFO', 'BUILT', 'u02', 'the simplest second value'],
  ['V1.04', '1 eviction rule', 'CLOCK (a read only sets a bit)', 'BUILT', 'u02', 'needed in u04 for the lock-on-read run'],
  ['V1.05', '1 eviction rule', 'a rule switched on a live cache', 'BUILT', 'u02', 'Flipkart 2024-06'],
  ['V1.06', '1 eviction rule', 'every other rule (SIEVE, S3-FIFO, 2Q, ARC and the rest)', 'TOLD', 'u02', 'linked to the earlier prep, one line each on its cost here'],
  ['V2.01', '2 rule wrappers', 'pinning', 'BUILT', 'u12', ''],
  ['V2.02', '2 rule wrappers', 'TinyLFU admission', 'BUILT', 'u12', 'no interview row; kept for the order of wrappers'],
  ['V2.03', '2 rule wrappers', 'the order of wrapping', 'BUILT', 'u12', ''],
  ['V3.01', '3 expiry', 'a TTL per entry', 'BUILT', 'u03', ''],
  ['V3.02', '3 expiry', 'expire after access', 'BUILT', 'u03', 'PhonePe 2024-11'],
  ['V3.03', '3 expiry', 'lazy check, heap purge on write, sweep by a call', 'BUILT', 'u03', ''],
  ['V3.04', '3 expiry', 'a sweeper thread over the real cache', 'BUILT', 'u04', ''],
  ['V3.05', '3 expiry', 'a timer wheel', 'TOLD', 'u03', 'linked'],
  ['V4.01', '4 threads', 'one lock inside the cache', 'BUILT', 'u04', ''],
  ['V4.02', '4 threads', 'atomic compound operations', 'BUILT', 'u04', ''],
  ['V4.03', '4 threads', 'a read-write lock, shown wrong for LRU', 'BUILT', 'u04', ''],
  ['V4.04', '4 threads', 'striping', 'BUILT', 'u04', 'a branch in the lab, not carried forward'],
  ['V5.01', '5 exits', 'the one funnel and removal causes', 'BUILT', 'u05', ''],
  ['V5.02', '5 exits', 'a listener after the lock', 'BUILT', 'u05', ''],
  ['V5.03', '5 exits', 'statistics that add up', 'BUILT', 'u05', ''],
  ['V6.01', '6 capacity unit', 'a count', 'BUILT', 'u01', ''],
  ['V6.02', '6 capacity unit', 'bytes through a weigher', 'BUILT', 'u06', ''],
  ['V6.03', '6 capacity unit', 'resize at run time', 'BUILT', 'u06', 'the absorb rep'],
  ['V6.04', '6 capacity unit', 'no capacity (a store)', 'BUILT', 'u21', 'the key-value track'],
  ['V7.01', '7 loading', 'a loader with one load per key', 'BUILT', 'u07', ''],
  ['V7.02', '7 loading', 'an absence remembered', 'BUILT', 'u07', ''],
  ['V7.03', '7 loading', 'refresh ahead', 'TOLD', 'u07', 'linked'],
  ['V8.01', '8 the store behind', 'write-through', 'BUILT', 'u08', ''],
  ['V8.02', '8 the store behind', 'write-behind', 'BUILT', 'u08', ''],
  ['V8.03', '8 the store behind', 'invalidate and invalidateAll', 'BUILT', 'u08', ''],
  ['V9.01', '9 dependencies', 'a cycle refused at add', 'BUILT', 'u09', 'Microsoft 2026-07'],
  ['V9.02', '9 dependencies', 'a topological order of the affected keys', 'BUILT', 'u09', ''],
  ['V9.03', '9 dependencies', 'recompute parents first, or drop', 'BUILT', 'u09', ''],
  ['V9.04', '9 dependencies', 'skip or cascade on eviction', 'BUILT', 'u10', ''],
  ['V9.05', '9 dependencies', 'the least-impact victim', 'BUILT', 'u10', 'Kotak 2026-04'],
  ['V10.01', '10 levels', 'N levels with promotion and demotion', 'BUILT', 'u11', 'PhonePe, Flipkart, Cleartrip, Amazon'],
  ['V10.02', '10 levels', 'statistics per level over a window', 'BUILT', 'u11', ''],
  ['V11.01', '11 the front', 'one builder with a stated order', 'BUILT', 'u13', ''],
  ['V11.02', '11 the front', 'a cache manager', 'BUILT', 'u13', ''],
  ['V11.03', '11 the front', 'the command loop', 'BUILT', 'u13', ''],
  ['V11.04', '11 the front', 'more than one machine', 'TOLD', 'u13', 'five minutes spoken; linked'],
  ['V12.01', '12 transactions', 'BEGIN, COMMIT, ROLLBACK with isolation', 'BUILT', 'u21', ''],
  ['V12.02', '12 transactions', 'nesting: merge into the parent', 'BUILT', 'u21', 'Heizen'],
  ['V12.03', '12 transactions', 'nesting: commit all', 'BUILT', 'u21', 'Microsoft 2024-06'],
  ['V13.01', '13 history', 'undo and redo', 'BUILT', 'u22', 'Coinbase 2024-09'],
  ['V14.01', '14 durability', 'a log, a snapshot, replay', 'BUILT', 'u23', ''],
];
tsv('values.tsv', ['id', 'axis', 'value', 'disposition', 'home', 'note'], V);

// ------------------------------------------------------------------ failures (between concerns)
const F = [
  ['an expired entry promoted or counted', 'u03'], ['a stale heap pair removes a key that was put again', 'u03'],
  ['the sweeper and a writer on one key', 'u04'], ['a read lock on an LRU read', 'u04'], ['check-then-act putIfAbsent', 'u04'],
  ['a listener called under the lock', 'u05'], ['an exit told twice, or never', 'u05'],
  ['store, then weigh: over budget after a refusal', 'u06'], ['a weigher that lies', 'u06'],
  ['a loaded value stored over a newer write', 'u07'], ['a slow load under the lock', 'u07'],
  ['a dirty entry evicted unflushed', 'u08'], ['two writers in two orders', 'u08'],
  ['a cycle accepted', 'u09'], ['children recomputed before parents', 'u09'], ['an edge left after its entry is gone', 'u09'],
  ['every key protected, nothing to evict', 'u10'],
  ['a key in two levels, or in none', 'u11'], ['lock order across levels', 'u11'],
  ['a heavy newcomer admitted against one small victim', 'u12'], ['the wrapper order reversed', 'u12'],
  ['a key expiring under an open transaction', 'u21'], ['two sessions committing one key', 'u21'], ['a listener told of a write that was rolled back', 'u21'],
  ['undo of an entry already expired', 'u22'], ['redo surviving a new write', 'u22'],
  ['a crash between the change and its log record', 'u23'], ['a torn last record', 'u23'], ['a log replayed twice', 'u23'],
];
tsv('failures.tsv', ['id', 'axis', 'failure (short)', 'disposition', 'home', 'how it is made to happen here'],
  F.map(([f, home], i) => ['F' + String(i + 1).padStart(2, '0'), 'between concerns', f, 'FORCE', home, 'a wrong version or a forced interleaving in that stage\'s lab, run once by stage.sh']));

// ------------------------------------------------------------------ standing follow-ups
tsv('standing.tsv', ['id', 'the standing follow-up', 'corpus', 'home in the plan', 'what answers it'], [
  ['S1', 'How would you test it?', 'see the earlier prep', 'u01, u16', 'the oracle and the invariant sheet; the write-the-tests card'],
  ['S2', 'What if a dependency throws?', 'see the earlier prep', 'u07, u08, u05', 'the loader, the store and the listener each throwing, run'],
  ['S3', 'What breaks first at scale?', 'see the earlier prep', 'u04, u13', 'the one lock measured; more than one machine, spoken'],
  ['S4', 'What does null or empty mean here?', 'see the earlier prep', 'u01', 'null refused; the miss is not a value'],
  ['S5', 'Can it be resized at runtime?', 'see the earlier prep', 'u06', 'the absorb rep'],
  ['S6', 'What does it cost in memory?', 'see the earlier prep', 'u01, u03, u09, u12', 'one line per concern on what it adds per entry'],
  ['S7', 'Edge cases, asked by name', 'see the earlier prep', 'u01', 'the oracle\'s named edges, grown every stage'],
  ['S8', 'Say the complexity before you write the method', 'see the earlier prep', 'u01', 'every spoken line carries it'],
  ['S9', 'Is it clean, modular, extensible?', 'see the earlier prep', 'u13, u14', 'the cost-of-change table; the defence'],
]);

// ------------------------------------------------------------------ seams (estimates; u13 prints measured beside them)
tsv('seams.tsv', ['axis', 'the seam', 'introduced at', 'estimated cost of one more value', 'redesign?'], [
  ['1 eviction rule', 'strategies/EvictionPolicy, extracted in stage 2 with insert, read, write and a victim; remove added in stage 3; candidates cold-first in stage 6', 'stage-02-rules (u02)', '1 new file, 40 to 80 lines; 1 line in the builder', 'no'],
  ['2 rule wrappers', 'the same interface, wrapping another rule', 'stage-12-wrappers (u12)', '1 new file; the order is the builder\'s', 'no'],
  ['3 expiry', 'strategies/ExpiryPolicy + models/ExpiryHeap', 'stage-03-expiry (u03)', '1 new file, about 20 lines', 'no'],
  ['4 threads', 'the lock inside services/Cache', 'stage-04-threads (u04)', 'striping: 1 new file plus every global thing split or shared', 'partly; striping is a branch'],
  ['5 exits', 'one private funnel; strategies/RemovalListener; models/CacheStats', 'stage-05-exits (u05)', '1 line in the funnel per new concern', 'no'],
  ['6 capacity unit', 'strategies/Weigher', 'stage-06-bytes (u06)', '1 new file, about 10 lines', 'no'],
  ['7 loading', 'strategies/Loader + the in-flight map', 'stage-07-loading (u07)', '1 new file', 'no'],
  ['8 the store behind', 'repository/Store + strategies/WritePolicy', 'stage-08-store (u08)', '1 new file per policy', 'no'],
  ['9 dependencies', 'models/DependencyGraph + strategies/DependentPolicy', 'stage-09-depend (u09)', '1 new file per answer', 'no'],
  ['10 levels', 'services/LeveledCache over a list of whole caches', 'stage-11-levels (u11)', '0 new files for one more level', 'no'],
  ['11 the front', 'services/CacheBuilder, services/CacheManager, the entry files', 'stage-13-assembly (u13)', '1 new file', 'no'],
  ['12 transactions', 'services/Session + models/WriteLayer; one atomic apply on the core', 'stage-14-transact (u21)', '1 new file per commit rule', 'no'],
  ['13 history', 'models/Command + services/History', 'stage-15-undo (u22)', '1 file per command kind', 'no'],
  ['14 durability', 'repository/Journal + repository/Snapshot', 'stage-16-durable (u23)', '1 new file per format', 'no'],
]);

// ------------------------------------------------------------------ combos: the interactions each stage forces
tsv('combos.tsv', ['unit', 'the earlier concerns this stage is forced against', 'invariants added to the sheet', 'the absorb rep'], [
  ['u01', 'none yet', 'I1 the map and the list hold the same keys. I2 size at most capacity', 'the core itself, 40 minutes'],
  ['u02', 'the extraction against the core demo (it must print the same); a switch against the order already held', 'I1 becomes index = rule, and holds across a switch', 'add a new rule live, 10 minutes'],
  ['u03', 'expiry x the rule; expiry x LFU counts; the stale heap pair', 'I3 every live deadline has a current heap pair. I4 no expired entry is returned', 'getAverage over the live entries, 10 minutes'],
  ['u04', 'the sweeper x a writer; lock on a read by rule; read-write lock; striping x global state (branch)', 'I5 the sheet holds at every lock release. I6 no lost update', 'getRandom in O(1), 10 minutes'],
  ['u05', 'a listener under the lock; a listener that throws; an expiry nobody read', 'I7 every exit told once, one cause. I8 counters add up', 'size or policy? a ghost counter, 10 minutes'],
  ['u06', 'weight x refusal (the exhibit); weight x expiry; weight x listener; a weigher that lies', 'I9 budget at least the sum of weights, even after a throw', 'resize at run time, 10 minutes'],
  ['u07', 'loader x expiry x threads; loader x lock; loader x budget; negative entry x TTL', 'I10 one load in flight per key. I11 an overtaken load is not stored', 'async get, 15 minutes'],
  ['u08', 'write-behind x eviction; store failure x cache state; two writers; invalidate x a load in flight', 'I12 a dirty entry never leaves unflushed. I13 cache and store agree after write-through', 'invalidate a namespace, 15 minutes'],
  ['u09', 'dependencies x exits; x expiry; x loader; x threads', 'I14 no cycle. I15 every edge joins two live entries', 'the order for a SET of changed keys, 10 minutes'],
  ['u10', 'dependencies x eviction; x byte budget; x the rule\'s order', 'I16 under skip, no evicted key had a live dependent. I17 a cascade leaves no orphan', 'pinned keys and the all-protected cache, 10 minutes'],
  ['u11', 'levels x exits; x TTL; x threads; x dependencies; x loader', 'I18 a key is live in at most one level. I19 leaving the last level is told once', 'add or remove a level at run time, 15 minutes'],
  ['u12', 'admission x weight; pinning x byte budget; admission x expiry; the two wrapper orders', 'I20 a pinned key never leaves by eviction. I21 a rejected candidate changes nothing', 'expired, then priority, then LRU, 20 minutes'],
  ['u13', 'every concern on, in one run; estimate against measured diff', 'I1 to I21 at once', 'a capacity per tenant through the manager, 15 minutes'],
  ['u21', 'transaction x expiry; x threads; x exits; x capacity on', 'I22 no session reads another\'s uncommitted write. I23 rollback restores. I24 commit is all or nothing', 'a value index true at commit, 15 minutes'],
  ['u22', 'undo x expiry; x transactions; x derived values; x capacity on', 'I25 undo then redo is the identity. I26 only committed changes are on the stack', 'as-of reads per key and sub-key, 15 minutes'],
  ['u23', 'log x transactions; x TTL; x threads; snapshot x writers; log x undo', 'I27 replay equals the live state. I28 logged before visible', 'a background snapshot, 15 minutes'],
]);
