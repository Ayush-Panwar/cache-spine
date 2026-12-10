# The cache spine: the plan (Stop 1)

Written 2026-10-02 by the planning session. Nothing is built yet. The learner approves, changes or
cuts this plan; only then is the machinery set up.

**Ruling recorded 2026-10-02 (the learner, at Stop 1):** add a key-value track after the assembly
(section 3b: units 21 to 24). The plan is now 24 units.

**APPROVED 2026-10-02 ("now start, choose the recommended").** The open decisions, as taken:
1. unit ids stay as planned; study order is u01 to u13, u21, u22, u23, u14 to u19, u24;
2. the spine order stands, threads at unit 4;
3. unit 12 (wrappers) is KEPT: the wrapper-order card and admission against weight need it;
4. **unit 20 (the multi-level brief as a round) is CUT**: unit 11 builds the levels with a rebuild
   rep, and unit 24 covers the machine-coding format. Its id stays unused;
5. dependencies are two units;
6. no rendered section before unit one; unit one is Stop 2, and the chain pauses after it;
7. no reacting interviewer;
8. the chain's four stops (cannot start, budget, handoff not advanced, usage limit) stay.

**AMENDED 2026-10-03 (the learner, after reading unit one: "why touch unlink initially? why not add
them later with explanation, on top of a simple cache").** Nothing is shown finished first
(`BRIEF.md`, `CORRECTIONS.md` T8). Unit one is the SIMPLE cache, grown: a plain map; a capacity; the
order in a simple list with its O(n) move measured; then a doubly linked list, where link and unlink
arrive as the fix. One class, no seam. Unit two EXTRACTS the eviction seam from that working cache
as a recorded diff, then plugs in the other rules. Later hooks arrive with their need: the rule is
told of a removal in stage 3, asked for several candidates in stage 6; the one funnel is stage 5;
decide-then-mutate is stage 6. Sections 2 and 7 describe where the design ends up. Where the rows of
section 3 say the seam is in unit one, this paragraph and `prep/plan/*.tsv` are right. The first
build of unit one is kept in `prep/_superseded/u01-first-build/`. Units, order and cost are unchanged
(the rebuild adds about $7, 0.3% of a week).

**APPROVED 2026-10-03 ("do the recommended and continue"): the design, the rewritten sections 3 and 3b, and the five points of `design/DESIGN.md` section 9 as recommended.** Design first (the learner: "plan the whole optimal, interviewer-intuitive solution with all the
variants or axes on it, and then design the prep").** The destination is designed, built and run:
`design/DESIGN.md`, `design/final/`, `design/stages/`, `design/STAGES.md`. Sections 3 and 3b are rewritten
from the stages; the units, hours and cost at the end of section 3b replace the line
below. Sections 2 and 7 are superseded by `design/DESIGN.md` sections 3 and 4 where they differ.

**So: 23 units, 1,523 minutes (about 25.4 hours), $276 to $345 at $12 to $15 a unit, 11.7% to 14.6%
of a Max week at $23.55 per 1%** ($414, 17.6%, if units run to $18). The machinery was set up the
same day; the plan tables are `prep/plan/*.tsv` (written by `prep/setup/make-plan.js`); where a
table and this file differ on u20, the table is right.

- Skill: `~/.claude/skills/lld-prep/SKILL.md`, sha256 `bb69226845ce6b19fc9e47c7770fa47efe5d75c49cf723d83a99f6608daa80f1`.
- Floor: `D:/LLD-trial/cache3/FLOOR.md`, sha256 `c344f01c3757b4e7d26b28889acd993a1e6be4b8c79bd65d29207da4285ccdec`.
- Inputs read: `START-HERE-NEW-PROBLEM.md` whole; `GAPS-AND-LEARNINGS.md` parts A, B, D, J;
  `CROSS-CUTTING-REQUIREMENTS.md`; `VARIANT-DECK.md`; the 505 delta rows (`research/DELTA.md`).
- Annexes: `plan/ANNEX-CHECKLIST.md` (every checklist item answered), `plan/ANNEX-BRIEFS.md` (every
  brief replayed line by line).

## 0. What this prep is, in one paragraph

One cache. Unit 1 writes its core from a blank file in about 40 minutes. Each later stage is that
whole product plus one concern, with every earlier concern still on. A concern, once in, is never
switched off again, and every later feature is written to hold it. Each stage ends with one timed
"absorb it" rep: a requirement the stage did not teach, added to the running stack against a clock.
The concepts themselves were taught in `cache3`; each page here derives the STACKING (what the new
concern does to the concerns already there) and links to the `cache3` unit for depth.

**The one claim the plan rests on.** Interviewers add parts to a working core, and judge whether the
core you wrote takes the next part without a rewrite. Evidence: the staged rounds (Meta 2025-11,
Coinbase 2024, Rippling 2024, Flipkart 2024-06 "add a new policy live", LinkedIn 2025-12), the
chains (Microsoft 2026-03: LRU, then TTL, then concurrency, then diagnosis; Uber 2024-06: expiry,
then concurrency), and the one-product briefs (PhonePe 2024-11). If this were wrong (if rounds were
separate questions on separate classes), `cache3` alone would be enough and this prep would add
nothing.

**Short of time? Stop after unit 6.** Units 1 to 6 are the core, the rule seam, expiry, thread
safety, exits and statistics, and the byte budget, all on one object. That covers the most repeated
chains. This line is information; the order does not bend to it.

## 1. The problem family (where the cache ends)

| sibling, by the name interviewers use | shared mechanisms | taught |
|---|---|---|
| "LRU / LFU cache", "design a cache", "cache with pluggable eviction" | O(1) map + list, the rule seam, TTL, the heap, one lock, listeners | **here** |
| "multi-level cache" (PhonePe, Flipkart, Cleartrip) | levels, promotion, demotion, per-level stats | **here** (unit 11) |
| "LRU cache with dependencies" (Microsoft), "smart cache" (Kotak) | graph, cycle check, Kahn's order, victim by impact | **here** (units 9, 10) |
| "in-memory key-value store / design Redis / in-memory database" | map, TTL, heap, lock; and on the same core: transactions, nesting, undo, a log, a snapshot, sessions | **here** (the key-value track, units 21 to 24; ruling 2026-10-02). Tables, typed columns and SQL-like filters (BitGo): OUT, another problem |
| "time-based key-value store" (Confluent, Uber) | a version per write, floor lookup | **here**: card C13 (u15) and the rep in u22 |
| "expiring set / counter / window" (Amazon, Uber) | deadlines, purge before answer | card rep here (C33) |
| "design a distributed cache" | routing, a ring, replication | spoken here (5 minutes); built in `cache3` u36, u37; rehearsed in `cache3` u42 |
| "rate limiter" | TTL-like windows, one lock, striping | its own prep (`D:/LLD/ratelimiter`) |
| "job scheduler with dependencies", "package install order" | Kahn's order, cycle detection | the algorithm is taught here inside unit 9; the scheduler is its own problem |

## 2. The design, chosen from the seam-and-cost table

The cost column is an ESTIMATE made before any code. Each stage records its real diff; unit 13
prints estimate against measured. A real diff far above its estimate marks a weak seam.

| axis | seam (the one point it plugs in) | values built | estimated cost of a NEW value | forces a redesign? |
|---|---|---|---|---|
| eviction rule | `strategies/EvictionPolicy` (insert, read, write, remove, candidates cold-first) | LRU, LFU, FIFO, CLOCK | 1 new file, 40 to 80 lines; 1 line in the builder's name table | no |
| rule wrappers | the same interface, wrapping another policy | Pinning, TinyLFU admission | 1 new file; the ORDER of wrapping is a builder decision | no |
| expiry | `strategies/ExpiryPolicy` (deadline after create, update, read) | fixed TTL, per-entry TTL, expire-after-access | 1 new file, about 20 lines | no |
| removal of the expired | inside the core: lazy on read, heap purge on write, a sweeper thread | all three | a timer wheel would replace `models/ExpiryHeap`: 1 file, core untouched (told, `cache3` u38) | no |
| capacity unit | `strategies/Weigher` | count (weigher = 1), bytes | 1 new file, about 10 lines | no |
| exits heard | `strategies/RemovalListener`, events queued under the lock, delivered after it | sync after unlock; async by an executor | 1 new file | no |
| statistics | `models/CacheStats` written at one funnel | counters; a window of the last N | fields in 1 file | no |
| thread safety | the lock is INSIDE `services/Cache` (one `ReentrantLock`) | one lock; striping as a branch | striping wraps N whole caches: 1 new file, but every GLOBAL thing (budget, heap, sketch, graph) must be split or shared; honest cost: touches the builder and 4 concerns | **partly: that is why it is a branch with a recorded ruling** |
| loading | `strategies/Loader`; single-flight map in `services/Loading` | sync loader, negative result, async get (rep) | 1 new file | no |
| the store behind | `repository/Store` + `strategies/WritePolicy` | write-through, write-behind | 1 new file per policy | no |
| transactions | `services/Session` holding a stack of `models/WriteLayer`; commit applies a write-set through the core's one lock | flat, nested, Microsoft's commit-all | 1 new file per commit rule; the core gains one method (apply a write-set atomically) | no |
| history | `models/Command` (do, undo) + `services/History` | undo, redo | 1 file per command kind | no |
| durability | `repository/Journal` (append, replay) + `repository/Snapshot`, fed from the funnel and the commit | log, snapshot, replay | 1 new file per format | no, because every change already passes two points (the funnel, the commit) |
| dependencies | `models/DependencyGraph` + `strategies/DependentPolicy` (on change: drop or recompute; on evict: skip or cascade) | drop, recompute, skip, cascade, least-impact victim | 1 new file per answer | no |
| levels | `services/LeveledCache` over a list of whole caches | N levels, promote, demote, grow | a level is one more assembled cache: 0 new files | no |
| where values live (C30) | not built: a `Storage` interface beside the index | told + card rep | estimated 1 interface, 2 files, and every exit must free storage: about 6 touch points | no, because every exit already passes one funnel |
| the clock | `models/Clock` injected | system, manual | 1 file | no |
| front | `Main.java`, one entry file per concern, `services/CacheManager`, the command loop | builder, manager, CLI | 1 file | no |

**The four decisions the table forces.**

1. **One funnel for every exit.** Every way an entry leaves (evicted, expired, removed, replaced,
   cascaded, demoted, cleared) calls one private method. It updates the index, the rule, the byte
   count, the heap's stale mark, the graph, the statistics and the event queue, in that order.
   "Every exit told once" is then true by construction, and a new concern adds one line there.
2. **Decide, then mutate.** A `put` works out everything that could refuse it (oversized, no victim,
   not admitted, a cycle) before it changes any state. A refused `put` leaves the cache exactly as
   it was. This is what avoids the `cache3` byte-budget defect (section 6, unit 6).
3. **The lock is inside the product, and user code never runs under it.** Weighers, loaders,
   listeners, recompute functions and store calls run outside the lock. Events are queued under the
   lock and delivered after it.
4. **Every concern has a neutral default.** No TTL means never expires; no weigher means weight 1;
   no listener means nobody is told. So an earlier stage's demo prints the same lines when run on a
   later stage, and a change in one is a recorded event, not noise.

## 3. The spine (the capability table)

**REWRITTEN 2026-10-03 from `design/STAGES.md`, and APPROVED the same day.** The section it replaces is kept in
`plan/PLAN-section3-before-2026-10-03.md`.

**What changed, in one paragraph.** The destination is now fixed and built: `design/final/` is
the whole cache with every concern on it, compiled and run, and `design/stages/` holds the 16
stages peeled from it. A unit no longer invents its stage. It starts from the previous stage,
grows the new concern on the page (a run that shows the need, then the one piece that serves
it), and arrives at exactly the files of its stage in `design/stages/`. Measured over the 15
stage steps: 1 reshape (the seam extraction in stage 2, `design/DESIGN.md` section 9) and 38
lines rewritten inside methods. Unit ids, the study order, the reps, the evidence and the cards
are as approved on 2026-10-02; what each unit ADDS is now read from its stage.

**The built units.** Units one, two and three were built before the destination was fixed and
are superseded (`prep/_superseded/u01-u03-old-way-2026-10-03/`; nothing is copied from them).
All three are REBUILT from the new stages: unit two reshaped unit one's entry, and unit three
changed the rule interface, which is exactly what the fixed destination removes. Their study
minutes in the table below are from those builds and will be re-measured.

Read left to right: what the unit adds (classes, fields, methods, from its stage), what it needs
first, the earlier concerns it is forced against, the invariants it adds to the one sheet, its
timed rep, and its evidence. "Files" is MEASURED from `design/stages/`: product files new +
changed, not counting the entry file, `Main`'s ledger lines, or `lab/oracle/`.

| unit | stage | what it adds | needs | interactions forced on purpose | invariants added | the timed "absorb it" rep | evidence | files |
|---|---|---|---|---|---|---|---|---|
| u01 | `stage-01-core` | the interview core from blank, grown: a plain map; a capacity; the order in a simple list and its O(n) move, measured; then `Node` (key, value, prev, next), `NodeList` around one sentinel, and `Cache` holding the map and the list. `get`, `put`, `size`, `keys`. Capacity below 1 and nulls refused; a miss is null. `put` in its final order: evict if new and full, then update or insert | nothing | none yet | I1 the map and the order hold the same keys. I2 size at most capacity. The run against a `LinkedHashMap` model, which every later stage repeats unchanged | the core itself, from an empty folder, 40 minutes, graded by the oracle | the opening: 189 companies (snapshot); 202 bare rows in the delta | 4 new |
| u02 | `stage-02-rules` | the seam extracted from the working cache, as the recorded diff: `EvictionPolicy` handed the NODE, with its four methods in their final form (`onInsert`, `onAccess`, `onRemove`, `coldFirst`); `LruPolicy` takes the `NodeList`; LFU (`Node.freq`, a list per count), FIFO, CLOCK (`Node.referenced`); `Policies.byName`; `Cache(int, EvictionPolicy)`; `setPolicy` on a live cache | u01 | a switch x the order already held (the new rule is handed the nodes coldest first); CLOCK's sweep changes bits while only looking (said, and shown by `keys()`) | I1 holds across a switch | C29: add a new rule live (MRU, or LFU with a smallest-key tie), 10 minutes | LFU rank-1 pivot; Flipkart 2024-06 / 2024-07; Amazon 2025-07 / 09 / 11; Razorpay 2025-06 | 6 new, 3 changed. **The one reshape: `Cache.list` becomes `Cache.policy`** |
| u03 | `stage-03-expiry` | `Node.ttl` and `Node.expiresAt`; an injected `Clock`; `put(k, v, ttl)`; private `find` (an expired entry leaves there and counts as absent); `ExpiryHeap` purged at the start of a write, at most 16 at a time; `sweep(maxWork)` by a call; `ExpiryPolicy` (after write, after access). The third constructor argument arrives, so `CacheBuilder` arrives | u01, u02 | expiry x the rule (an expired entry is never promoted, never counted, and leaves before any live victim); expiry x LFU (what happens to its count); a heap pair left stale by an update or a re-arm | I3 every live entry that expires has a heap pair no later than its deadline. I4 no expired entry is ever returned | C28: `getAverage()` over the live entries, 10 minutes | Microsoft 2026-03, Amazon 2026-03 / 2026-07, Uber 2024-06, Juspay 2026-06, Coinbase 2024, PhonePe 2024-11 | 7 new, 3 changed |
| u04 | `stage-04-threads` | one `ReentrantLock` inside the cache: `lock`, `try`, `finally` around every public body with the lines inside untouched; the write path becomes private `write(fresh)`, and `newNode` builds the node before the lock; `putIfAbsent`, `replace`, `compute` (the function runs outside the lock; store only if nobody wrote in between); `startSweeper` over the real cache; `close` | u01 to u03 | the sweeper x a writer on one key; which rules need the lock on a read (LRU rewrites the order, CLOCK sets a bit: both run, measured); why a read-write lock is wrong here; check-then-act `putIfAbsent`; striping x global state run as a BRANCH | I5 the sheet holds at every quiet point. I6 no lost update: 6 threads, 3,000 keys, all there | C31: `getRandom()` in O(1), safe under the lock, 10 minutes | "make it thread-safe": most rounds; Microsoft 2026-03, Uber 2024-06, Confluent, Amazon 2024-04 | 0 new, 2 changed |
| u05 | `stage-05-exits` | the one funnel, private `exit(node, cause)`, replacing three hand-written removals; `tell`; events queued under the lock and delivered by `afterUnlock`; `RemovalCause`, `RemovalEvent`, `RemovalListener`; `CacheStats`; `remove`, `peek`, `containsKey`, `clear`, `stats` | u01 to u04 | a listener under the lock (forced: one that calls back deadlocks or re-enters; the JVM's own report); a listener that throws; an expiry nobody read (told by whom, when) | I7 every exit is told exactly once. I8 inserts = live + left | C27: "misses exceed hits: size or policy?" (a ghost cache of evicted keys), 10 minutes | Cleartrip 2025-01, Flipkart STATS, PhonePe STAT, Microsoft 2026-03 | 4 new, 3 changed |
| u06 | `stage-06-bytes` | `Weigher`; `Node.weight`, `Cache.weight`; private `selectVictims(need, self)`: decide, then mutate. The count is the same code with a weigher of 1 | u01 to u05 | weight x refusal (THE NAMED EXHIBIT: the earlier prep's run, a store-then-weigh copy of the defect in the lab, and the sheet catching it); weight x expiry (the expired give their bytes back first); weight x listener (one put, many exits, each told); a weigher that lies | I9 the weight is the sum of the live weights and within the budget, after EVERY operation. I21 a refused put changes nothing | resize at run time: shrink the budget, evict down, every exit told, 10 minutes | Tripjack 2026; Amazon 2022 "each with a size"; standing follow-up S5 | 1 new, 5 changed |
| u07 | `stage-07-loading` | `Loader`; `Load` (one in flight per key); private `joinLoad` in the same hold of the lock that saw the miss, `finishLoad` outside it, `overtake`; a load that fails; `rememberAbsent` and `Node.absent` | u01 to u06 | loader x expiry x threads (a load in flight when the key is written or removed); loader x lock (a slow load under the lock; a loader that asks for its own key); loader x budget (a loaded value that cannot be kept is returned uncached); a remembered absence x TTL | I10 at most one load in flight per key. I11 a loaded value overtaken by a write is not stored | async get: a future from the same load, 15 minutes | PhonePe 2024-11, Amazon 2022-01, HDFC 2026-07 (stampede) | 2 new, 5 changed |
| u08 | `stage-08-store` | `Store`, `MapStore`; a queue of `StoreWrite` filled under the lock in the cache's own order, emptied by one flusher under a second lock; `WritePolicy` says when (`WriteThrough`, `WriteBehind`); `flush`; `invalidate`, `invalidateAll`; `Node.dirty`; the loader defaults to the store's `read` | u01 to u07 | write-behind x eviction (a dirty entry leaving forces the flush: the funnel again); store failure x cache state (the entry leaves; the cache never claims what the store refused); two writers in two orders (the wrong version: call the store after unlocking); invalidate x a load in flight | I12 an entry not yet in the store has its write queued. I13 after a flush the cache and the store agree. From here the oracle demands every get equal the last write exactly | C23: invalidate every key in a namespace, 15 minutes | PhonePe 2024-11 and 2026, Paytm 2025, HDFC 2026-07, Visa | 6 new, 6 changed |
| u09 | `stage-09-depend` | DEPENDENCIES I (Microsoft): `DependencyGraph` (a cycle refused at add by a walk up the parents; `order(key)` by Kahn's algorithm); `addDependency`; a parent's change drops its dependents or, with `recomputeDependents`, loads them again after the lock, each after what it depends on; an exit takes its dependents with it, cause DEPENDENCY | u01 to u08 | dependencies x exits (the cascade is four lines in the funnel); x expiry (a parent expires); x loader (recompute is a load: outside the lock, single flight); x threads (the graph under the same lock); x budget (a victim's family is counted before anything leaves) | I14 no cycle. I15 every edge joins two live entries | multi-source order: the recompute order for a SET of changed keys, 10 minutes | Microsoft SDE-2 2026-07 (full LLD round); Kotak 2026-04; 13 same-loop rows | 1 new, 4 changed |
| u10 | `stage-10-depevict` | DEPENDENCIES II (Kotak): the rule interface gains `default protects(node)`; `PolicyWrapper` (a rule around a rule); `ParentGuardPolicy` ("skip"); `LeastImpactPolicy` (the victim that costs least to lose, ties by the rule); `Node.cost`; private `wrap`, `impact` | u01 to u09 | dependencies x eviction (nothing may leave: the put is refused and changes nothing); x byte budget (a cascade frees more than asked); x LRU order (equal impacts keep the rule's order) | I16 under "skip", an eviction never takes a dependent with it. I17 a cascade leaves no orphan (I15) | C24: pinned keys as a second protection, and the all-protected cache, 10 minutes | Kotak 2026-04; Microsoft 2026-07 | 3 new, 4 changed |
| u11 | `stage-11-levels` | `LeveledCache` over a list of whole caches built by the same builder; read top-down and promote; a full level hands its victim down (its listener writes into the next level); the last level grows; delete everywhere; `LevelSpec`, `LevelStats` (the time of the last N reads and writes). The loader, the dependencies and the outside listener live once, above the levels. `Cache` is not touched | u01 to u10 | levels x exits (a demotion is not a removal to the outside listener); x TTL (the deadline travels in the event); x threads (one lock around a move; the window where a key is in neither level, forced on the version without it); x dependencies (one graph over all levels); x loader (only a miss at every level loads) | I18 a key is live in at most one level. I19 an entry that leaves the levels is told | add or remove a level at run time (Flipkart), 15 minutes | PhonePe 2024-11 / 2025-11, Flipkart, Cleartrip 2025-01, Amazon 2025-06 / 2022-01 | 3 new, 1 changed |
| u12 | `stage-12-wrappers` | the rule interface gains `default admit(key, victims)`; `PinningPolicy`, `Node.pinned`, `pin`, `unpin`; `TinyLfuPolicy` over a `FrequencySketch` (count-min) | u01 to u11 | admission x weight (one heavy newcomer must beat the SUM of the small entries it would push out); pinning x byte budget (pinned bytes make a put impossible: refused); admission x expiry (an expired victim needs no contest); the two wrappers in both orders: predicted, run, and the SAME, because the cache hands the contest the real victims; the wrapper that picks its own victim, where the order does matter, as the wrong version | I20 a pinned key never leaves by eviction. I21 holds for a rejected newcomer | C04: expired first, then lowest priority, then LRU, as one more rule, 20 minutes | no interview row for admission (production: Caffeine); pinning PREDICTED; C04 British Petroleum 2023, Tesla. Lowest evidence in the spine | 3 new, 6 changed |
| u13 | `stage-13-assembly` | `CacheBuilder.validate` (a configuration that means nothing is refused before a cache exists); `CacheManager` (get-or-create by name, one step); `CommandLoop` (a table of handlers); the full `put`, `get` and `remove` sequences drawn once (`design/DESIGN.md` section 4); the cost-of-change table from the 15 recorded diffs | all | every concern on, in one run; estimate against measured diff per seam | the whole sheet at once | C25: a capacity per tenant through the manager, 15 minutes | PhonePe 2024-11, Amazon 2024-11, Ixigo 2024-11, Cleartrip commands, Endurance 2019, Heizen 2026 | 2 new, 1 changed |
| u14 | none | (built after u23) the stack and the key-value track defended from `design/DESIGN.md` sections 6 and 7: each decision with its alternative and why it lost; the owned weaknesses (the journal under the lock, serial write-through, a refused update, the size of `Cache`, CLOCK's sweep); each claim with a file, a line and a recorded diff | u13 | none | none | the thirty-second and the two-minute defence, spoken, on a rubric | S9 "clean, modular, extensible": 35 rows / 20 companies (snapshot) | 0 |
| u15 | none | card reps I, a new OPERATION on the stacked cache: C11 prefix scan, C12 value index, C13 as-of reads, C35 n-th item, C36 the key as a query, C37 sub-keys, C30 a storage seam. Each lands as `design/DESIGN.md` section 5 says: derived state kept true in `write()` and `exit()` | u13 | each card against exits and expiry | none | seven cards, 10 to 15 minutes each, each graded | Coinbase, Atlassian, Zoho, CRED, Confluent, Uber, Amazon | 0 (graders in `prep/drills`) |
| u16 | none | card reps II, a DISGUISE or no capacity: C22 push / pull, C34 first user seen once, C33 the expiring set and counter, G09 write the tests | u13 | none | none | four cards, 15 minutes each, each graded | Twilio, Amazon (7 rows), Uber (3 rows), MongoDB, Microsoft 2025-10 | 0 |
| u17 | none | ROUND: the core, cold, 40 minutes, behind a disguised opening, with one twist at minute 30 ("now LFU") | u01, u02 | none | none | 45 minutes, oracle + spoken rubric | Flipkart 2023-02; Amazon 2022-03 | 0 |
| u18 | none | ROUND: the ladder, parts revealed one at a time, earlier parts' tests re-run | u13, u22 | none | none | 75 minutes, graded per part | Coinbase 2024, Meta 2025-11, Rippling 2024, Uber, Opendoor | 0 |
| u19 | none | ROUND: the Microsoft dependency prompt, cold, 60 minutes, one line of prompt; the hidden questions must be asked | u09, u10 | none | none | 60 minutes, oracle + rubric | Microsoft SDE-2 2026-07 | 0 |

Unit ids are fixed. No unit is split for length and none is renumbered (ruling 2026-09-25). u20
was cut at approval and stays unused.

## 3b. The key-value track (ruling 2026-10-02: built here)

Same product, same core, built by the same builder with NO capacity set, so nothing is evicted.
Every earlier concern stays compiled in and on. Each stage also forces one run with a capacity ON.

| unit | stage | what it adds | needs | interactions forced on purpose | invariants added | the timed "absorb it" rep | evidence | files |
|---|---|---|---|---|---|---|---|---|
| u21 | `stage-14-transact` | TRANSACTIONS with nesting: `Session` (one client), a stack of `WriteLayer`; a read sees its own layers first; `Write` (a value and an absolute deadline; null is a delete); COMMIT hands the cache ONE write-set and `Cache.applyAll` applies all of it or none under the one lock, after checking the `Node.version` of every key the transaction saw (first commit wins, `ConflictException`); `CommitRule`: `MergeIntoParent` (Heizen) and `CommitAll` (Microsoft, with `count()` and the exception with nothing open); BEGIN, COMMIT, ROLLBACK in the command loop | u01 to u13 | transaction x expiry (a ttl set inside counts from the SET; a key that expires under an open transaction is a conflict); x threads (two sessions committing one key; a commit while the sweeper runs); x exits (the listener hears a write at COMMIT, never at the buffered SET); x capacity ON (a key with an uncommitted write is evicted underneath it: conflict) | I22 no session ever reads another's uncommitted write. I23 after ROLLBACK the store is as it was. I24 a commit is all or nothing | C12: a value index (keys by value, COUNT) true at commit and invisible before it, 15 minutes | Zoho, Rippling 2024 / 2026-06, Amazon, Uber 2022 / 2024, Opendoor, Gojek, Coinbase, Wells Fargo, Microsoft 2024-06 (nested), Heizen 2026 | 7 new, 3 changed |
| u22 | `stage-15-undo` | UNDO and REDO: `applyAll` returns what it overwrote, as a write-set, so `WriteCommand` (a `Command`) undoes by applying that; `History` (two piles; a new change empties the undone one); one SET, one DELETE and a whole transaction are the same class; `Write.version` puts the old version back so the undo below still applies | u21 | undo x expiry (undoing the delete of an entry whose deadline has since passed: it stays gone); undo x transactions (inside one it is refused: ROLLBACK); undo x another session's write (refused, the command stays); x capacity ON (undo of an entry the cache evicted: conflict, said and run) | I25 undo then redo leaves the state it found. I26 only committed changes can be undone | as-of reads per key and sub-key (Coinbase 2025-01), 15 minutes | Coinbase 2024-09; G02's rows (text editors, Zeta, Postman, ServiceNow) | 3 new, 4 changed |
| u23 | `stage-16-durable` | DURABILITY: `Journal`: one checksummed line per change, appended under the lock before the change is visible; a transaction is ONE record; a torn last record is cut off at replay; a change is an absolute statement, so replay is safe to repeat; `save` writes a snapshot beside the old one, renames it, and starts a new log; `recover` in the builder; `Codec`; SAVE in the command loop | u21, u22 | log x transactions (one record, or none); log x TTL (deadlines logged as absolute ticks; an entry expired at replay is skipped); log x threads (the order of records is the order of commits); log x undo (an undo is logged like any change; the piles are not kept); a crash forced mid-record | I27 replay of snapshot and log equals what was committed, checked by killing the store at a random operation. I28 a record is in the log before its change is visible to another session | a snapshot that does not block writers (copy under the lock, write outside), 15 minutes | Heizen 2026, Gojek 2024, Rubrik 2019, Paytm 2021, Uber 2026-02, Coinbase 2026-02, LinkedIn 2024-02, BitGo 2024-02 | 2 new, 3 changed |
| u24 | none | ROUND: the Heizen brief, cold, as the machine-coding hand-over it was: package, driver, tests, README | u21 to u23 | none | none | 120 minutes, graded by an oracle per requirement line and the hand-over checklist | Heizen 2026-09-24 (the learner's own round) | 0 |

Labelled: the layer stack, command-with-inverse and log-snapshot-replay are canonical. "Undo is
the write-set that apply returned" and "first commit wins, by a version per entry" are this
kit's way of building them; the pages say so. The brief's own suggested approach (a read-write
lock over a hash map) is the brief's, and the page says where the stack differs.

**Build and study order.** u01 to u13, then u21, u22, u23, then u14, u15, u16, u17, u18, u19, u24.

**What each stage's session is given, and what it must hit.** `design/stages/<stage>/` is the
target: the unit's `prep/code/stages/<stage>/` must end with the same product files, the same
entry file, and the same sheet and oracle (plus its own `lab/uNN/` steps and wrong versions,
which the target does not have). `bash prep/stage.sh` prints a WARN line for every file that differs from
the target, is missing, or is extra.

**Units, hours, cost.**

| | units | study minutes | priced tokens | share of a Claude Max week ($23.55 per 1%) |
|---|---|---|---|---|
| measured so far, the three superseded units | 3 | 68, 72, 89 | $7.14, $8.71, $11.04 = $26.89 | 1.1% (spent) |
| this design session | none | none | $12.08 when this was written (`cost-tool/cost.js session`) | 0.5% (spent) |
| to build: the 16 stages (u01 to u13, u21 to u23) | 16 | 1,026 | $144 to $208 at $9 to $13 a unit | 6.1% to 8.8% |
| to build: defence, cards, rounds (u14 to u19, u24) | 7 | 557 | $63 to $91 | 2.7% to 3.9% |
| **to build, total** | **23** | **1,583 minutes, about 26.4 hours** | **$207 to $299** | **8.8% to 12.7%** |

The price per unit is the measured range of the three built units ($7 to $11), raised a little
because later stages carry more code. The risk is the other way from before: a unit that copies
its shape from a stage that already runs has less to discover. If units run to $15, the build is
$345, 14.6% of a week. Study minutes are the plan's estimates, except the first three; each row
is corrected when its unit is built.

## 4. Branches (linked, not rebuilt)

Unit 2 shows the seam taking a rule; it builds four (LRU, LFU, FIFO, CLOCK) because two interactions
later need them (LFU for expiry x counts; CLOCK for "a read that only sets a bit"). Every other rule
is a link to the `cache3` unit that built it, with one line on what it would cost here (one file).

| stays in `cache3`, linked from | what | why not rebuilt |
|---|---|---|
| u02 | MRU, LIFO, Random, LRM (u06); segmented LRU (u11); 2Q, LRU-K (u12); SIEVE (u13); S3-FIFO (u14); sampled rules (u17); Morris counter, hybrid (u18); ARC, LIRS, CLOCK-Pro (u41) | alternative values of one seam; zero or one interview row each |
| u02 | measuring rules on workloads, Belady (u09) | a measurement, not a stacking |
| u01 | the wrong shapes (u03); `LinkedHashMap` and the key traps (u04); the edges (u02) | the core's depth |
| u03 | the three-event expiry policy in full (u20); timer wheel, one timer per key (u38) | u03 builds the two values briefs ask for |
| u04 | striping in full (u27); the lock-order deadlock (u28); buffered reads with no lock (u38) | striping is run here as a branch off stage 4, not carried (ruling below) |
| u07 | refresh-ahead, XFetch, bulk load (u39) | one brief line (PhonePe bonus: refresh-after), told with the link |
| u08 | write-around, reading your own write (u32); the lease (u34) | no row in the delta |
| u11 | a disk tier and its codec (u35); weak and soft references, slabs (u40) | levels here are caches; where bytes live is card C30 |
| u13 | the cluster: routing, the ring, replication, cross-node invalidation (u36, u37) | spoken here in 5 minutes; a second process is not a class design |
| u13 | the single-threaded loop measured against locks (u41) | the loop here is only the front |
| rounds | the round performed beat by beat (u10); the formats (u42, u43); pressure (u44); the day sheet (u50) | round craft is taught once, there |

**Recorded ruling on striping (the tower rule's one exception).** Striping is built and run in
stage 4's lab, measured, and NOT carried forward. Reason: the product after stage 4 gains five
global things (budget, heap, statistics, graph, sketch). A striped product would have to split or
share each one in every later stage, which doubles every later diff for a value with no interview
row beyond "then striping" as a spoken step. The page says what each global thing would cost.

## 5. The dependency stages (units 9 and 10)

Two prompts, two units, planned as two now (not a split for length).

- **Unit 9, Microsoft.** `addDependency(child, parent)`. A cycle is refused AT ADD: before the edge
  is stored, walk from `parent` up its own parents; if `child` is reached, throw, nothing changed.
  When a parent's value changes, the affected set is its descendants; Kahn's algorithm over that
  induced subgraph gives an order with every parent before its children; each is recomputed in that
  order through the loader path (outside the lock, single-flight), or dropped. The hidden questions
  become configuration: on a parent's change, DROP or RECOMPUTE.
- **Unit 10, Kotak.** On eviction, the second hidden question: SKIP a victim with live dependents
  (the rule offers its next candidate), or CASCADE (the victim's descendants leave first, children
  before parents, cause DEPENDENCY). Then the victim rule: impact(key) = its own recompute cost plus
  its descendants'; evict the least impact, ties broken by the rule's own order. The page shows the
  impact computed by a walk per eviction, then kept incrementally, with the cost of each.
- **Labelled.** Kahn's and the cycle check are canonical. "Skip or cascade" and "impact = own cost
  plus descendants'" are this kit's reading of two short prompts (the Kotak candidate's own design:
  a graph, DFS for impact, evict the least); the pages say so.

## 6. The invariant sheet, the oracle, and the named exhibit

- **One sheet.** `lab/oracle/Invariants.java`, carried forward and grown by every stage (I1 to I28
  in sections 3 and 3b). The cache exposes one read-only `audit()` that the sheet reads.
- **One oracle.** `lab/oracle/RandomOps.java`: fixed seeds, a few thousand random operations over
  EVERY operation the stage has (put, get, remove, tick the clock, sweep, add a dependency, a
  failing loader, a refusing rule), the whole sheet checked after every operation, one VERDICT line.
  From stage 4 a second run drives it from several threads and checks at every quiet point.
- **Shown failing, once.** Per stage, one wrong version (one line deleted from the funnel, or a
  mutate-before-decide) is run through the oracle by `stage.sh` and its failing verdict is shown on
  the page as a teaching run. It is not a trial of a checker and nothing waits on it (no-verify
  ruling, section 12).
- **The `cache3` byte-budget defect: the spine AVOIDS it, and shows it.** `cache3`'s
  `BasicCache.put` of a held key stores the heavier value, then asks for a victim; a refusing rule
  throws there, with the cache over budget (10 bytes of 8). The spine's fresh `put` is written
  decide-then-mutate: it computes the new weight and selects victims BEFORE storing, so a refusal
  leaves the cache unchanged. Why avoid rather than repeat: I9 ("including an operation that
  throws") is on the sheet from stage 6, so a repeat would fail the spine's own oracle on its first
  seed. Unit 6 keeps the defect as an exhibit: the `cache3` recording named by path
  (`cache3/prep/code/stages/stage-37-pivots/lab/u45/runs/combos.txt`), a store-then-weigh wrong
  version compiled in stage 6's lab and run to the same failure, and the oracle's verdict on it.
  The second cell (a refusing rule under a loader makes `get` throw) is decided in unit 7: the
  loaded value is returned uncached and counted, with the run.

## 7. The assembly (unit 13)

**The builder's stated order**, outermost first, and why:

1. the manager (a name to a cache), because one program holds several caches;
2. levels (a list of whole caches), because a level is a complete cache and must not know it is one;
3. loading and the store, because a miss is defined by the levels together;
4. the core with its one lock: expiry, budget, dependencies, the funnel, statistics;
5. rule wrappers, outermost protection first: Pinning(Admission(rule)), because a pinned key must
   never be offered as a victim, even to the admission contest;
6. the rule (LRU by default).

Thread-safe by default: there is no builder option that returns an unlocked cache.

**The wrapper-order card.** Pinning(TinyLFU(LRU)): the contest never sees a pinned key. Against
TinyLFU(Pinning(LRU)): admission asks for a victim first, is handed a pinned key's neighbour, and a
newcomer can lose to a victim that would never have been evicted. The learner predicts the two
outputs on one trace, then runs both.

**The sequence, drawn once** (as a call sequence on the page, with the reason beside each step).

`put(key, value)`:
1. outside the lock: refuse null; weigh the value. Why first: user code never runs under the lock.
2. refuse a value heavier than the whole budget. Why here: cheapest check, nothing touched.
3. lock.
4. purge due deadlines (bounded work). Why before eviction: the expired are free room; never evict
   a live entry while a dead one holds space.
5. find the held entry; an expired one counts as absent and leaves through the funnel.
6. work out the room needed (new weight, or the growth of an update).
7. select victims, cold-first, skipping the protected (the key itself, pinned, with dependents
   under "skip"). No victim: refuse, nothing changed.
8. a new key meets admission against the selected victims. Lost: nothing changed, counted.
9. NOW mutate: victims leave through the funnel (cascades first), the value is stored, the byte
   count, the rule, the deadline and the heap pair are updated.
10. note the dependents that must be recomputed; queue the events.
11. unlock.
12. outside the lock: write to the store by the write policy; deliver events in order; recompute
    dependents, parents before children.

`get(key)`:
1. lock. 2. look up. 3. an expired entry leaves through the funnel and counts as a miss. Why before
the rule: an expired entry must not be promoted or counted. 4. live: tell the rule, re-arm an
access deadline, count a hit. 5. unlock, deliver events. 6. on a miss: the next level, then the
loader (single-flight, outside the lock), then `put`.

**`Main.java` stays small.** It holds the numbered requirements, the out-of-scope line, the ledger
(one line per class; a later stage's line says which stage added it) and the CORE demo only. Each
concern gets one small entry file at the stage root (`RulesMain`, `ExpiryMain`, `ThreadsMain`,
`ExitsMain`, `BytesMain`, `LoadingMain`, `StoreMain`, `DependMain`, `DepEvictMain`, `LevelsMain`,
`WrappersMain`, `AssemblyMain`, then `TransactMain`, `UndoMain`, `DurableMain`), carried forward. No check makes a stage reprint earlier demos.
Instead the tower check is: every earlier entry file, run on the LATEST stage, reproduces its
recording, or that stage's diff record names it and says why it changed.

## 8. The variant cards, every one placed

| card | placed | where |
|---|---|---|
| C01 LFU | built | u02 |
| C02 pluggable rule | built | u01 (the seam), u02 |
| C03 TTL per key | built | u03 |
| C04 expired, then priority, then LRU | absorb rep | u12 (if u12 is cut: u16) |
| C05 byte budget | built | u06 |
| C06 dependencies, topological sort | built | u09; cold round u19 |
| C07 least recompute cost | built | u10 |
| C08 transactions | built | u21 |
| C09 nested | built | u21 |
| C10 undo / redo | built | u22; ladder u18 |
| C11 prefix scan | card rep | u15: an ordered index kept true on every exit, through the funnel's event |
| C12 value index / COUNT | card rep, twice | u15 (kept true on every exit); u21 (kept true at commit) |
| C13 as-of reads | card rep, twice | u15; u22 (per key and sub-key) |
| C14 thread-safe | built | u04, and held by every later stage |
| C15 survive a restart | built | u23; cold in u24. (Write-behind's crash is still forced in u08.) |
| C16 loader | built | u07 |
| C17 write-through, write-behind | built | u08 |
| C18 tell me on eviction | built | u05 |
| C19 hit rate | built | u05 |
| C20 more than one machine | spoken | u13 (5 minutes), linked to `cache3` u36, u37 |
| C21 command line | built | u13 |
| C22 push / pull | card rep | u16 |
| C23 tag / namespace | absorb rep | u08 |
| C24 pinned | built | u12; absorb rep in u10 |
| C25 per tenant | absorb rep | u13 |
| C26 multi-level | built | u11; round u20 |
| C27 size or policy? | absorb rep | u05 |
| C28 average over live entries | absorb rep | u03 |
| C29 switch the rule live | built + absorb rep | u02 |
| C30 a storage seam | card rep | u15 |
| C31 getRandom | absorb rep | u04 |
| C32 cache manager | built | u13 |
| C33 expiring set / counter | card rep | u16 |
| C34 first user seen once | card rep | u16 |
| C35 n-th item / N most recent | card rep | u15 |
| C36 the key as a query | card rep | u15 |
| C37 sub-keys | card rep | u15 |
| G01 thread-safe | built | u04 |
| G03 plans as data | told | u13 (a per-tenant limit looked up, never a branch) |
| G05 notify | built | u05 |
| G08 change configuration live | built | u02 (rule), u06 (budget), u11 (levels) |
| G09 write the tests | card rep | u16; the oracle in every stage |
| G02 undo | built | u22 |
| G04 survive a restart | built | u23 |
| G06, G07 | other preps | a hold with a deadline, an idempotency key: booking and payment problems |

**All of C08 to C13 and C15 are taken here** (ruling 2026-10-02). C08, C09, C10 and C15 are BUILT
in the key-value track (u21 to u23); C11, C12 and C13 are timed cards.

**The moves grid (M1 to M8) over the entry.** Every cell is a card above or out: M1 attribute (TTL
C03, weight C05, priority C04, version C13, owner C25, cost C07: all placed); M2 relation
(depends-on C06, group / namespace C23, parent / sub-key C37, level C26: placed); M3 rule uses it
(C01, C04, C07, C24: placed); M4 operation (C11, C12, C13, C28, C31, C35 placed; C08 to C10
built in the track); M5 constraint (C14, C05, C26 placed; C15 built in the track; C20 spoken); M6 interface (C18, C19,
C21, C27, C29, C32 placed; sessions: u21); M7 borrowed (C22, C33, C34 placed; a limiter's plans
G03 told); M8 a classic structure (topological sort C06 built; heap u03 built; trie C11 card;
count-min sketch u12; union-find and interval tree: OUT, no cache row uses either).

## 9. The checklist and the briefs

Every item of `CROSS-CUTTING-REQUIREMENTS.md` is answered in `plan/ANNEX-CHECKLIST.md`: 71 items,
**57 APPLIES** (each with its unit), **12 TOLD** (each with the page that says it), **2 OUT** (each
with its reason). None is silent. (Counted from the annex by script, not typed.)

Every brief in the brief bank (17) is replayed line by line in `plan/ANNEX-BRIEFS.md`: 109 lines,
105 built or repped here, 4 out. Summary:

| brief | lines | built or repped here | out, with the reason |
|---|---|---|---|
| 1 Heizen Mini-Redis | 14 | 14 | 0 (u21, u23; cold in u24) |
| 2 Microsoft dependencies | 3 | 3 | 0 |
| 3 Kotak smart cache | 3 | 3 | 0 |
| 4 PhonePe in-memory cache | 11 | 10 | 1: refresh-after (told, `cache3` u39) |
| 5 PhonePe multilevel | 9 | 9 | 0 |
| 6 PhonePe multi-level with times | 9 | 8 | 1: storage change by level (card C30) |
| 7 Flipkart levels | 6 | 6 | 0 |
| 8 Cleartrip ZipReel | 10 | 9 | 1: the movie domain model (not the cache's) |
| 9 Flipkart run-time policy | 4 | 4 | 0 |
| 10 Coinbase four parts | 9 | 9 | 0 (undo u22; versions per sub-key u22 rep; persistence u23) |
| 11 Microsoft transactions | 7 | 7 | 0 (u21) |
| 12 Microsoft senior | 4 | 4 | 0 |
| 13 Amazon LFU + TTL | 3 | 3 | 0 |
| 14 Uber Redis-like node | 5 | 5 | 0 (the log: u23) |
| 15 Amazon cache type + storage type | 4 | 3 | 1: DTO mappers (not a cache concern) |
| 16 Uber expiring cache / counter | 5 | 5 | 0 |
| 17 Confluent average | 3 | 3 | 0 |

## 10. Rounds

| round | unit | clock | shape | graded by |
|---|---|---|---|---|
| the core from blank | u01 (taught, then repped), u17 (cold, disguised, with a twist) | 40 + 5 | one prompt | the rebuild oracle from an EMPTY folder; the spoken line on a rubric |
| the ladder | u18 | 75 | parts behind reveals; a part opens only when the last passes; earlier parts' tests re-run. Part 1 get / set / delete; 2 prefix scan; 3 TTL and "as of a time"; 4 undo and redo (Coinbase's own part 4, built since u22); then thread safety as the spoken close | one oracle per part |
| the Microsoft dependency prompt | u19 | 60 | one line of prompt. The answers to the hidden questions sit behind reveals that open only when the learner has written the question | oracle (cycle refused, order valid, eviction rule) + rubric (questions asked) |
| the multi-level brief (cut candidate) | u20 | 100 | machine coding: package, driver, tests, README | oracle + hand-over checklist |
| the Heizen brief, cold | u24 | 120 | machine coding, the brief as it was given, stretch goals marked | an oracle per requirement line + hand-over checklist |

Each stage's page also carries a rebuild rep from the PREVIOUS stage (the room reaches it as a
follow-up), graded by that stage's oracle, and the absorb rep of section 3. Round CRAFT (clarify,
scope contract, complexity aloud, the demo as an audit) is not re-taught; it is `cache3` u10, linked.
No round's solution appears on a page studied before it.

A round that REACTS to the learner's answers was done once in `cache3` (u48). Not repeated here
unless the learner asks (section 13).

## 11. Standing follow-ups, failures, devices, scorecard

**Standing follow-ups** (the `cache3` set S1 to S9, each given a home on the stack):
S1 test it: the oracle, every stage; card G09. S2 a dependency throws: u07 (loader), u08 (store),
u05 (listener). S3 what breaks first at scale: u04 measured; u13 spoken. S4 null / empty: u01.
S5 resize at run time: u06 rep. S6 memory cost: u01 said aloud; u03 (a heap pair per write), u09
(edges), u12 (the sketch): one line each on what the concern adds per entry. S7 edges by name: each
stage's oracle. S8 complexity before the method: every spoken line. S9 clean / extensible: u13's
cost-of-change table, u14.

**The failure inventory this prep owns** is the failures BETWEEN concerns (the per-concept failures
are homed in `cache3/prep/plan/failures.tsv`, 83 of 83). Each is forced in the unit named: an expired
entry promoted or counted (u03); a stale heap pair removing a re-put key (u03); the sweeper and a
writer on one key (u04); a read lock on LRU (u04); check-then-act `putIfAbsent` (u04); a listener
under the lock (u05); an exit told twice or never (u05); store-then-weigh over budget (u06); a
weigher that lies (u06); a loaded value stored over a newer write (u07); a slow load under the lock
(u07); a dirty entry evicted unflushed (u08); two writers in two orders (u08); a cycle accepted
(u09); children recomputed before parents (u09); an orphan edge after an exit (u09); every key
protected (u10); a key in two levels, or in none (u11); lock order across levels (u11); a heavy
newcomer admitted against one small victim (u12); the wrapper order reversed (u12); a key expiring
under an open transaction (u21); two sessions committing one key (u21); a listener told of a write
that was rolled back (u21); undo of an entry already expired (u22); redo surviving a new write
(u22); a crash between the change and its log record (u23); a torn last record (u23); a log
replayed twice (u23). 29 failures, 29 forced, 0 told only.

**Combinations.** `cache3` ran 28 pairwise cells, one run each. Here every concern is on in every
later stage, and the oracle runs every operation against the whole sheet: the grid is not sampled,
it is the product. The 29 forced interactions above are the named cells.

**Devices** (found in `cache3/prep/plan/DEVICES.md`; the ones this prep leans on): the SAME trace
stepped on stage N and stage N+1 side by side (what the new concern changed); the call sequence of
`put` drawn and redrawn as it grows; the funnel as one annotated method, a line lit per stage; the
sheet as a table with the row a wrong version breaks; predict-before-run on every interaction;
the changed file shown whole with computed marks; the diff's size as a bar per seam (estimate
against measured). New here: the stage-over-stage stepper and the growing sequence.

**Scorecard against the floor** (`cache3/FLOOR.md`). Size is not a line.

| line | floor (`cache3`) | target | direction |
|---|---|---|---|
| concerns on at once in the last stage | 1 product per concern; `CacheBuilder` builds a plain cache | **15 concerns on one object** | more |
| classes that are thread-safe in the last stage | 2 of about 40 (GAPS A1) | **every class reachable from the builder** | more |
| invariants checked after every operation by one oracle | each unit's grader checks its own piece | **28 on one sheet, every stage** | more |
| interactions between concerns forced in a run | 28 pairwise cells, one run each | **29 named + the whole-stack oracle** | more |
| timed "absorb it" reps | 0 | **16**, plus 11 card reps | more |
| entry-file lines at the last stage | 2,411 (`Main.java`, stage 37) | **`Main.java` under 150; each entry file under 200** | less |
| time to the first graded rep | 59 minutes (u01) | about 62 (the rep itself is 40) | hold: reason, the rep IS the interview core |
| the transferable lines (colour, verbatim runs, network, bookkeeping) | as built | aimed at, by copying the page system; checked as warnings only | hold, not enforced |
| planted-defect trials and evasions per checker (floor lines 14, 14a, 28) | 1.00, with a one-command re-verify | **0: removed by the no-verify ruling of 2026-10-02** | **down, by the learner's ruling** |

Qualitative floor items: steppable state, computed change marks, retrieval before reveals, graded
cold reps, the defence with receipts, the day sheet: MATCHED by reuse of the page system. WRITTEN
OFF, with the reason "taught in `cache3`, linked": the from-zero foundation, the 29 rules, the
workload bench, the round craft unit, the formats units, the cluster build.

**Share of evidence against share of build** (delta class A + B rows, by what the row asks):

| concern | evidence | build | gap justified by |
|---|---|---|---|
| the core and its rule (LRU, LFU, pluggable) | about 250 rows | 2 units + 1 round | under-built on purpose: `cache3` holds the depth |
| TTL / expiry | about 35 rows | 1 unit + 1 card | none needed |
| threads | about 12 rows, and "most rounds" | 1 unit, then held by 9 more | none |
| levels | 8 rows, 5 full briefs | 1 unit + 1 round | none |
| statistics, listeners | about 8 rows | 1 unit | none |
| loading, the store | about 8 rows | 2 units | PhonePe's brief asks both by name |
| dependencies | 2 prompts | 2 units + 1 round | the learner's requirement; a full LLD round at Microsoft; missed once (GAPS J5) |
| byte budget | 2 rows | 1 unit | the named exhibit (ruling 2026-09-27); the budget invariant |
| admission, pinning | 0 rows | 1 unit | only the wrapper-order card (GAPS B5): the cut candidate |
| transactions, nesting | 9 companies (J2 + delta), 2 full briefs | 1 unit + 1 round | none |
| undo / redo | 1 company on a store (Coinbase); built widely elsewhere (G02) | 1 unit | the learner's ruling; the ladder's real part 4 |
| durability | 8 companies | 1 unit | none |

## 12. Machinery

Two rulings shape this section. (1) Copy from `cache3/prep` and change; the skill's "build tooling
fresh" is set aside for this prep by the learner's instruction. (2) **No verify and no blocking
process** (`START-HERE-NEW-PROBLEM.md` section 3, 2026-10-02): no `verify.sh`, no planted-defect
or evasion trials, no gate that stops a unit, no waiting on other processes, no chain post-check
that halts the run. The skill's "How you know" (gates that fail, each proved on a planted defect) is
set aside by that ruling.

**What a unit's session does, and nothing more.**

1. Compiles and runs its own stage ONCE: `bash prep/stage.sh stage-NN-name` (seconds). It compiles
   the stage, runs `Main`, every entry file and the oracle, writes each output as the stage's
   recording, and records the diff against the previous stage. Where an EARLIER entry file prints
   something different on this stage than its earlier recording, it prints a warning line; it does
   not stop.
2. Builds and looks at its page: `bash prep/unit.sh uNN` (about 1.5 s; the page checks print
   WARNINGS and always exit 0), then `bash prep/look.sh` for the browser pass at 1280 / 1440 / 1920.
3. Writes its section in `prep/REPORT.md`, with a "Wrong or unsure" list: every warning it saw,
   every run that surprised it, anything it could not finish. That list is the only place a defect
   is raised. Nothing is re-run until green; nothing is handed on as a witness.

| copy as is | `build/build.js`, `dsl.js`, `client.js`, `sheet.js`, `src.js`, `terms.js`, `units.js`; `build/gates/htmlparse.js`, `termscan.js`, `run.js`; `build/out/look.html`; `overview.js`, `chain-tail.js`, `code/record-diff.js`, `REVIEW-PROMPT.md` |
|---|---|
| copy and change | `build/gates/gates.js`, `ui-gates.js`, `unit.sh`, `look.sh`, `build/out/serve.js`, `start.sh`, `chain.js` (below) |
| NOT copied | `verify.sh`; `build/gates/selftest.js` and `evasions.js` (the planted-defect and evasion trials); `build/gates/stage-gates.js`, `memo.js`, `diagnose.js` (they exist only for verify) |
| write new | `prep/stage.sh` (step 1 above), `BRIEF.md`, `FLOOR.md` (the `cache3` floor, with this plan's lines), `CORRECTIONS.md`, `STATUS.md`, `NEXT-SESSION.md`, `prep/REPORT.md`, `prep/plan/units.tsv` and the other plan tables, `prep/build/lessons/` |

Changes:

1. **Page checks become warnings.** `gates.js` and `ui-gates.js` keep their checks (a quoted run
   equals its file, no two code blocks touching, nothing loaded from the network, explanations
   beside code, the stated minutes match the page, `cache3` links resolve), but each one only
   prints `WARN <check>: <what>`; `unit.sh` and `look.sh` always exit 0. The `sitting` check
   keeps no limit. A unit is never failed by a check.
2. **`chain.js`.**
   - `TRANSCRIPTS` and the skip in `otherBuildsActive` become `D--LLD-trial-cache-spine`.
   - Default model `claude-opus-5-5` with `--effort medium`; `--per-pct` default 23.55.
   - The post-check that ran `verify.sh --quick` is REMOVED, with `--full-every`.
   - Every remaining post-check (the report has the unit's section, the page file exists, the
     look output exists, claude's exit code, `is_error`) is WARN-ONLY: the chain writes the
     warning into `prep/chain/LOG.md` and the unit's `.json`, and goes on to the next unit.
   - The wait for leftover check processes (`gateProcs`, the free-memory wait and the
     other-builds wait in the preflight) is REMOVED. The chain never waits on another process.
   - Its ADDENDUM to each session says: compile and run the stage once, look at the page, report
     what is wrong; do not run any verify; do not wait for or stop any other process.
   - Unit naming: `uid` pads to two digits and `word()` reaches seventy-nine, so 24 units fit;
     shown by `--dry-run` before the first real run.
   - **What still stops the chain, because none of them is a post-check on a unit's work:** claude
     cannot be started; the run's money budget or the per-unit cap ($25) is reached; the handoff
     was not advanced (the next prompt names a unit whose report section already exists, so going
     on would build the same unit twice); claude reports a usage or rate limit. If the learner
     wants any of these four to be warn-only as well, say so; the last two would then loop.
3. **The tower checks, as output of the one run, not gates.** `stage.sh` prints three things as
   plain lines for the session to read and report: `Main`'s core demo against stage 1's
   recording; each earlier entry file against its recording; the oracle's VERDICT line. The oracle
   and the sheet stay (they are the product's own test, section 6). The stage's wrong versions
   (for example store-then-weigh in unit 6) stay too: they are teaching runs shown on the page,
   run once by `stage.sh`, not trials of a checker.
4. **`start.sh`.** The corpus block points at `research/DELTA.md` and `delta-rows.tsv`; it
   prints the tower rule, the unit's rows, and the `cache3` unit to link for depth, with its
   section ids, so the link helper can be filled without opening the page. Its "what is already
   enforced" block, its self-test counts and its "run the full verify once" advice are removed;
   in their place: the three steps above.
5. **Reading `cache3`.** A unit's session may read the `cache3` page and stage it links to. The
   spine's code is written fresh; nothing is copied from a `cache3` stage.
6. **Every `cache3` reference on a page is a link that opens the `cache3` page** (ruling
   2026-10-02).
   - **The form.** A relative link from `cache-spine/prep/uNN.html` to
     `../../cache3/prep/uMM.html#section-id` (the section ids already exist on the `cache3` pages,
     for example `u35.html#tiers`). A reference to `cache3` code links the file under
     `../../cache3/prep/code/stages/...`. No absolute URL, no port and no drive letter is ever
     written into a page.
   - **How the two sites are served, so the link works.** Both preps sit under `D:/LLD-trial`, so
     the relative link resolves in both ways a page is opened: (a) from disk, by opening
     `D:/LLD-trial/cache-spine/prep/index.html`; (b) from ONE loopback viewer whose root is the
     PARENT folder. The spine's copy of `serve.js` changes two lines: its root becomes
     `D:/LLD-trial` and its port 8732 (`cache3`'s own viewer keeps 8731 and its own root, so the
     two never collide). The spine is then at `http://127.0.0.1:8732/cache-spine/prep/u01.html` and
     the same server answers `/cache3/prep/u35.html`. `.java` is added to its text types so a
     code link opens as text. Loopback only, nothing published. `look.sh` starts this viewer
     itself and does not wait for or stop anyone else's.
   - **Written one way only.** A lesson names a `cache3` unit through one DSL helper,
     `c3('u35', 'tiers', 'the two-tier cache')`, which emits the link.
   - **The page check `cache3Links`** (a warning, like the others): (1) every link into
     `cache3` resolves to a file that exists on disk; (2) its `#fragment` is an id present in
     that file; (3) every visible mention of a `cache3` unit or stage sits inside such a link;
     (4) no link is absolute. `look.sh` also fetches each distinct link through the viewer and
     warns unless it gets a 200 and the target element.
   - **What it cannot promise.** If `cache3` is moved or its pages are rebuilt with other ids,
     the check warns on the next page build and names each broken link; it repairs nothing.

**What the no-verify ruling costs, said once.** No check is proved able to fail, and none can stop
a unit. A page whose quoted output no longer matches its file, a later stage that changed an
earlier demo, or a broken link will ship with one warning line in a report. The check is now the
learner reading each unit's "Wrong or unsure" list (the chain's log gathers them in one table).

**One thing this deviates from in the skill, for the learner to accept or refuse.** The skill's
Stop 1 brings one rendered section. This session was told to build nothing, so there is none. The
look is the one already approved in `cache3`, carried by copying its page system. The first
rendered page is unit 1, at Stop 2, where the look can still be changed at the cost of one unit.

## 13. Cost, size, and what the learner is asked to decide

Minutes are estimates (read + rebuild rep + absorb rep), corrected on each row after its unit is
built. Cost is priced tokens at about $12 to $15 a unit on Opus 5.5 at medium effort; the weekly
share uses $23.55 per 1% of a Claude Max week (calibrated 2026-09-23).

| units | minutes | cost | share of a week |
|---|---|---|---|
| u01 to u13 (the 13 stages) | 62, 49, 58, 60, 51, 49, 63, 63, 65, 56, 68, 54, 65 = 763 | $156 to $195 | 6.6% to 8.3% |
| u14 defence | 45 | $12 to $15 | 0.5% to 0.6% |
| u15, u16 cards | 100, 72 | $24 to $30 | 1.0% to 1.3% |
| u17 to u19 rounds | 55, 85, 70 | $36 to $45 | 1.5% to 1.9% |
| u20 the multi-level round | 110 | $12 to $15 | 0.5% to 0.6% |
| u21 to u23 the key-value track | 72, 61, 70 = 203 | $36 to $45 | 1.5% to 1.9% |
| u24 the Heizen round | 130 | $12 to $15 | 0.5% to 0.6% |
| **24 units** | **1,633 minutes, about 27.2 hours** | **$288 to $360** | **12.2% to 15.3%** |
| machinery setup (one session, after approval) | none | about $15 to $25 | 0.6% to 1.1% |

Risk on the price: a tower stage carries more code than a `cache3` unit and extends an oracle. If
units run to $18, the build is $432, 18.3% of a week. The chain's per-unit cap stays at $25.

**Decisions asked of the learner.**

1. **Approve, change or cut the spine order** (section 3): core, rules, expiry, threads, exits,
   bytes, loading, store, dependencies I and II, levels, wrappers, assembly. Threads sit at unit 4,
   early, so nine later stages must hold them.
2. **Cut candidate A: unit 12 (admission and pinning wrappers).** No interview row asks admission.
   If cut: pinning moves into unit 10 beside "skip", the wrapper-order card becomes
   Pinning(DependencyGuard(LRU)) in unit 13, C04 moves to u16, and "admission x weight" is told
   with a link to `cache3` u15. Saves one unit ($12 to $15, about 0.6%).
3. **Cut candidate B: unit 20 (the multi-level brief as a 90-minute round).** The prompt asked for
   three rounds; this is a fourth, proposed because the brief repeats at PhonePe and Flipkart.
4. **Dependencies as two units** (Microsoft, then Kotak), planned so now. Or one long unit.
5. **Striping as a branch** in stage 4's lab, not carried (the recorded ruling in section 4).
6. **RULED 2026-10-02: transactions with nesting, undo / redo and durability are BUILT here**, as
   the key-value track (section 3b), with a cold round on the Heizen brief. Distributed stays
   spoken, striping a branch, the extra eviction rules linked.
7. **No rendered section at this stop** (section 12): accept, or ask for one before the build.
8. **A reacting interviewer** for the Microsoft round (a fresh main session that answers the hidden
   questions differently each time) in place of the static page: off unless asked.

## 14. The plan reviewed against itself (three passes)

- **Does every requirement have a home?** Every delta brief line and every checklist item is in an
  annex with a unit or a reason. Lines with no home found on the first pass and then placed:
  expire-after-access (u03), async loading (u07 rep), statistics over a window (u11), a level
  removed at run time (u11 rep), the key as a query (C36 card).
- **Is anything taught after it is used?** The sweeper thread needs the lock: so unit 3 sweeps by a
  call and unit 4 makes it a thread. Listeners need the lock's "after unlock" point: so exits come
  after threads. Demotion needs the exit event: levels come after exits. Recompute needs the
  loader: dependencies come after loading. The wrapper-order card needs the byte budget and
  protection: wrappers come after bytes and dependencies.
- **Is any structure copied rather than earned?** The entry-file form and the fixed small `Main`
  come from the rate limiter's tower; they are adopted because GAPS D4 measured the alternative
  (2,411 lines). The stage count is not the rate limiter's 12: it is one stage per concern with
  interview evidence, plus two required by the learner (dependencies, the exhibit).
- **What rests on a low count and is still taught?** Dependencies (2 prompts), bytes (2 rows),
  admission (0). Each is named with its reason in section 11; admission is offered for cutting.
- **Weak points owned.** Estimated minutes for u15 (100) and u20 (110) are long; under the ruling
  they are not split. The "decide, then mutate" rule makes CLOCK's victim selection impure (its
  sweep clears bits while only looking); unit 2 says so and unit 6 measures what it costs.

## After approval (not before)

Set up the machinery (section 12); write `plan/units.tsv`, `STATUS.md` with "## Next", and
`NEXT-SESSION.md` with a prompt block for unit 1 containing `bash prep/start.sh u01`; dry-run the
chain. After the build: update the prep column in `VARIANT-DECK.md` for every card in section 8.
