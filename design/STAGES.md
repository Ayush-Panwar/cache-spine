# The stages: the final solution, peeled back one concern at a time

Written 2026-10-03. `design/final/` is the destination (`design/DESIGN.md`). The stages are that
solution with the later concerns removed, last first, until only the 40-minute core is left. They
are not written one by one: `design/tower/` is one tagged source tree, and
`node design/tools/peel.js` writes each stage as "every line whose tag is at or below this stage".
So a line a stage ships is, by construction, still there in every later stage, unless the tower
marks it as replaced; and every such replacement is counted below.

## The rule, and how it is checked

A later stage may add a class, a field, a method, or lines inside a method. It may not rename,
move, or change the type or signature of anything an earlier stage shipped.

`node design/tools/reshape.js` checks it over the compiled classes of each pair of consecutive
stages. The table below is its output from the last run, unedited. "RESHAPES" are declarations
(classes, fields, methods, private ones included) that the earlier stage has and the later one
does not have in the same form. "Changed lines" are lines inside methods of the product that the
later stage rewrote; they are not reshapes and are listed so nothing is hidden.

```
stage                 new files  files touched  lines added  changed lines  RESHAPES
stage-02-rules                6              3          175              8         1
    RESHAPE  services.Cache: private final models.NodeList<K, V> list;
stage-03-expiry               7              3          185              5         0
stage-04-threads              0              2          131              1         0
stage-05-exits                4              3          186              4         0
stage-06-bytes                1              5           44              2         0
stage-07-loading              2              5          111              4         0
stage-08-store                6              6          186              1         0
stage-09-depend               1              4          176              4         0
stage-10-depevict             3              4           97              4         0
stage-11-levels               3              1          313              0         0
stage-12-wrappers             3              6          123              0         0
stage-13-assembly             2              1           82              0         0
stage-14-transact             7              3          234              3         0
stage-15-undo                 3              4           70              2         0
stage-16-durable              2              3          258              0         0

RESHAPES over 15 stage steps: 1        lines changed inside methods: 38
```

**The one reshape, R1 (stage 2):** `Cache.list` becomes `Cache.policy`. It is the extraction of
the eviction seam from the one-class core, which the learner ruled should happen in unit two.
Ruled 2026-10-03: kept.

## What ran

`bash design/tools/run.sh` compiles each stage alone, runs `Main`, every entry file and the
oracle, and writes each output to that stage's `lab/entries/`. From the last run, unedited:

```
== bash design/tools/run.sh   (2026-10-03 02:45, openjdk version "26.0.2.1" 2026-08-18) ==
stage-01-core       7 java files   1 entry files  core demo: recorded          earlier entry files identical:  0
    VERDICT: PASS  seeds 6, operations 29718, checks 54000, failures 0
stage-02-rules     14 java files   2 entry files  core demo: same as stage 1   earlier entry files identical:  1
    VERDICT: PASS  seeds 6, operations 29964, checks 54000, failures 0
stage-03-expiry    22 java files   3 entry files  core demo: same as stage 1   earlier entry files identical:  2
    VERDICT: PASS  seeds 6, operations 31058, checks 54000, failures 0
stage-04-threads   23 java files   4 entry files  core demo: same as stage 1   earlier entry files identical:  3
    VERDICT: PASS  seeds 6, operations 266364, checks 54030, failures 0
stage-05-exits     28 java files   5 entry files  core demo: same as stage 1   earlier entry files identical:  4
    VERDICT: PASS  seeds 6, operations 267424, checks 72030, failures 0
stage-06-bytes     30 java files   6 entry files  core demo: same as stage 1   earlier entry files identical:  5
    VERDICT: PASS  seeds 6, operations 267424, checks 72030, failures 0
stage-07-loading   33 java files   7 entry files  core demo: same as stage 1   earlier entry files identical:  6
    VERDICT: PASS  seeds 6, operations 267424, checks 72030, failures 0
stage-08-store     40 java files   8 entry files  core demo: same as stage 1   earlier entry files identical:  7
    VERDICT: PASS  seeds 6, operations 268187, checks 72030, failures 0
stage-09-depend    42 java files   9 entry files  core demo: same as stage 1   earlier entry files identical:  8
    VERDICT: PASS  seeds 6, operations 269044, checks 72030, failures 0
stage-10-depevict  46 java files  10 entry files  core demo: same as stage 1   earlier entry files identical:  9
    VERDICT: PASS  seeds 6, operations 269044, checks 72030, failures 0
stage-11-levels    50 java files  11 entry files  core demo: same as stage 1   earlier entry files identical: 10
    VERDICT: PASS  seeds 6, operations 287044, checks 90030, failures 0
stage-12-wrappers  54 java files  12 entry files  core demo: same as stage 1   earlier entry files identical: 11
    VERDICT: PASS  seeds 6, operations 288000, checks 90030, failures 0
stage-13-assembly  57 java files  13 entry files  core demo: same as stage 1   earlier entry files identical: 12
    VERDICT: PASS  seeds 6, operations 288000, checks 90030, failures 0
stage-14-transact  65 java files  14 entry files  core demo: same as stage 1   earlier entry files identical: 13
    VERDICT: PASS  seeds 6, operations 306000, checks 126030, failures 0
stage-15-undo      69 java files  15 entry files  core demo: same as stage 1   earlier entry files identical: 14
    VERDICT: PASS  seeds 6, operations 306000, checks 126030, failures 0
stage-16-durable   72 java files  16 entry files  core demo: same as stage 1   earlier entry files identical: 15
    VERDICT: PASS  seeds 6, operations 308400, checks 126460, failures 0
final              72 java files  outputs identical to stage-16-durable: 17 of 17
    VERDICT: PASS  seeds 6, operations 308400, checks 126460, failures 0
```

- "core demo: same as stage 1": `Main` prints the same ten lines in all 16 stages.
- "earlier entry files identical": every entry file an earlier stage shipped prints, on this
  stage, exactly what it printed there. 120 comparisons, 120 identical.
- The oracle's operation count grows because each stage adds its operations and its runs: the
  thread run at stage 4, the levels run at 11, the sessions run at 14, the restart run at 16.

## Stage by stage

For each stage: what it adds (so: what is removed to get the stage before it), the files, and
the lines of the previous stage it rewrote.

### stage-01-core: the 40-minute core
Three product files. `models/Node` (key, value, prev, next). `models/NodeList` (a doubly linked
list around one sentinel: `addFirst`, `unlink`, `moveToFront`, `last`, `hotter`, `coldFirst`;
no counter yet, nothing in stage 1 asks the list its size).
`services/Cache` (capacity, the map, the list; `get`, `put`, `size`, `keys`, `audit`). Plus
`Main`, and `lab/oracle/` with invariants I1 and I2 and the run against a `LinkedHashMap` model.
`put` is already in its final order: if the key is new and the cache is full, evict; then update
or insert.

### stage-02-rules: the rule behind an interface
New: `strategies/EvictionPolicy` (`onInsert`, `onAccess`, `onRemove`, `coldFirst`), `LruPolicy`,
`LfuPolicy`, `FifoPolicy`, `ClockPolicy`, `Policies.byName`, `RulesMain`.
Changed: `Cache` (field `policy` in place of `list`; constructor `Cache(int, EvictionPolicy)`;
`setPolicy`), `Node` (`freq`, `referenced`), `NodeList` (a counter, `size`, `isEmpty`: LFU asks whether
a count's list is empty, CLOCK how long the ring is).
Rewritten: 8 lines of `Cache`, each `list.x(node)` becoming `policy.onX(node)`. **Reshape R1.**

### stage-03-expiry: entries that expire
New: `Clock`, `ManualClock`, `ExpiryHeap`, `ExpiryPolicy`, `ExpireAfterWrite`,
`ExpireAfterAccess`, `CacheBuilder`, `ExpiryMain`.
Changed: `Cache` (`put(k, v, ttl)`, `sweep`, private `find` and `expireDue`; the constructors now
go through the builder), `Node` (`ttl`, `expiresAt`), `Audit`. Sheet: I3.
Rewritten: 5 lines. The two old constructors' bodies become one line each (`this(new
CacheBuilder...)`), and `map.get(key)` becomes `find(key)` where an expired entry must count as
absent.

### stage-04-threads: thread-safe by default
New: `ThreadsMain`. No new product file.
Changed: `Cache` (the lock; `lock`, `try`, `finally` around every public body, with the lines
inside untouched; the write path becomes private `write(fresh)` with `newNode` before the lock;
`putIfAbsent`, `replace`, `compute`, `startSweeper`, `close`), `CacheBuilder` (`sweepEvery`).
Oracle: the thread run, I5 and I6.
Rewritten: 1 line (`node = new Node<>(key, value)` becomes `node = fresh`).

### stage-05-exits: every exit told once
New: `RemovalCause`, `RemovalEvent`, `CacheStats`, `RemovalListener`, `ExitsMain`.
Changed: `Cache` (private `exit`, `tell`, `afterUnlock`, `deliver`; `remove`, `peek`,
`containsKey`, `clear`, `stats`; one `afterUnlock()` line after each unlock), `CacheBuilder`,
`Audit`. Sheet: I8. Oracle: I7.
Rewritten: 4 lines. The three places that removed an entry by hand (`map.remove` and
`policy.onRemove`) each become one call to the funnel.

### stage-06-bytes: a budget in bytes; decide, then mutate
New: `Weigher`, `BytesMain`.
Changed: `Cache` (`weight`; private `selectVictims`; the decide block in `write`), `Node`
(`weight`), `CacheStats` (`rejected`), `CacheBuilder`, `Audit`. Sheet: I9 in place of I2.
Oracle: I21, a refused put changes nothing.
Rewritten: 2 lines: the single eviction (`if the key is new and the cache is full`, take the
first candidate) is replaced by the victim loop.

### stage-07-loading: a get that loads
New: `Loader`, `Load`, `LoadingMain`.
Changed: `Cache` (`loads`; private `joinLoad`, `finishLoad`, `overtake`), `Node` (`absent`),
`CacheStats`, `CacheBuilder` (`loader`, `rememberAbsent`), `Audit`.
Rewritten: 4 lines: the end of `get` (`return null` becomes `return finishLoad(...)`), and three
checks that must now treat a remembered absence as "no value".

### stage-08-store: the store behind
New: `Store`, `MapStore`, `WritePolicy`, `WriteThrough`, `WriteBehind`, `StoreWrite`,
`StoreMain`.
Changed: `Cache` (the write queue and the flush lock; `flush`, `invalidate`, `invalidateAll`),
`Node` (`dirty`), `RemovalCause` (`INVALIDATED`), `CacheStats`, `CacheBuilder`, `Audit`.
Sheet: I12. Oracle: from here every get must equal the last value written, exactly, because a
miss reads the store; and I13 after the thread run.
Rewritten: 1 line (the loader defaults to the store's `read`).

### stage-09-depend: dependencies, cycles and order
New: `DependencyGraph`, `DependMain`.
Changed: `Cache` (`addDependency`; private `family`, `dependentsChanged`, `recompute`; the
cascade in `exit`), `RemovalCause` (`DEPENDENCY`), `CacheBuilder` (`recomputeDependents`),
`Audit`. Sheet: I14, I15.
Rewritten: 4 lines: a victim now leaves with everything computed from it, so the victim loop
counts the whole family, and two loops check an entry is still there before removing it.

### stage-10-depevict: eviction that knows the graph
New: `PolicyWrapper`, `ParentGuardPolicy`, `LeastImpactPolicy`, `DepEvictMain`.
Changed: `EvictionPolicy` (default `protects`), `Cache` (private `wrap`, `impact`), `Node`
(`cost`), `CacheBuilder` (`cost`, `skipParents`, `leastImpact`). Oracle: I16.
Rewritten: 4 lines: the two places that install a rule now install `wrap(rule)`, and the victim
loop asks `protects`.

### stage-11-levels: levels of whole caches
New: `LeveledCache`, `LevelSpec`, `LevelStats`, `LevelsMain`.
Changed: `RemovalEvent` (`expiresAt`, and a second constructor). `Cache` is not touched: a level
is a cache built by the same builder. Oracle: the levels run, I18 and I19.
Rewritten: 0 lines.

### stage-12-wrappers: pinning and admission
New: `PinningPolicy`, `TinyLfuPolicy`, `FrequencySketch`, `WrappersMain`.
Changed: `EvictionPolicy` (default `admit`), `PolicyWrapper`, `Cache` (`pin`, `unpin`; four
lines in `write`), `Node` (`pinned`), `CacheBuilder` (`wrap`, `admission`, `pinning`), `Audit`.
Sheet and oracle: I20.
Rewritten: 0 lines.

### stage-13-assembly: one builder, a manager, a command line
New: `CacheManager`, `CommandLoop`, `AssemblyMain`.
Changed: `CacheBuilder` (`validate`). Rewritten: 0 lines.

### stage-14-transact: transactions, nested
New: `Session`, `Write`, `WriteLayer`, `ConflictException`, `CommitRule`, `MergeIntoParent`,
`CommitAll`, `TransactMain`.
Changed: `Cache` (`applyAll`, `version`, `clock`; one line in `write`), `Node` (`version`),
`CommandLoop` (BEGIN, COMMIT, ROLLBACK; SET, GET and DEL now go through the session).
Oracle: the sessions run against a model of the committed store, I22 to I24.
Rewritten: 3 lines, all in `CommandLoop`.

### stage-15-undo: undo and redo
New: `Command`, `WriteCommand`, `History`, `UndoMain`.
Changed: `Session` (`undo`, `redo`; a commit is now a command), `Write` (`version`), `Cache`
(two lines in `applyAll`), `CommandLoop` (UNDO, REDO). Oracle: undo and redo in the sessions
run, I25 and I26.
Rewritten: 2 lines.

### stage-16-durable: surviving a restart
New: `Journal`, `Codec`, `DurableMain`.
Changed: `Cache` (`save`, private `recover`; one line in `write`, one in `exit`, the record
frame in `applyAll` and `clear`), `CacheBuilder` (`durable`), `CommandLoop` (SAVE).
Oracle: the restart run, I27. Rewritten: 0 lines by the count above, which ignores indentation; the
loop of `applyAll` moves one level deeper inside the new `try`/`finally` (the recorded diff, which does
not ignore indentation, shows it as changed lines).

## The invariants, and where each is checked

| | the rule | checked by |
|---|---|---|
| I1 | the map and the eviction rule hold the same keys, each once | sheet, every operation, from stage 1 |
| I2 | never more entries than the capacity | sheet, stages 1 to 5; from stage 6 it is I9 |
| I3 | every live entry that expires has a heap pair no later than its deadline | sheet, from stage 3 |
| I4 | an expired entry is never returned | oracle from stage 8 (every get equals the last write); `ExpiryMain` before that |
| I5 | the sheet holds whenever no thread is inside the cache | oracle thread run, from stage 4 |
| I6 | no lost update: 6 threads, 3,000 keys, all there | oracle thread run |
| I7 | every exit is told exactly once | oracle, every operation, from stage 5 |
| I8 | inserts = live + left | sheet, from stage 5 |
| I9 | the weight is the sum of the live weights, and within the budget | sheet, from stage 6 |
| I10 | one load in flight per key | `LoadingMain` (8 threads, 1 call). Not in the oracle |
| I11 | a loaded value overtaken by a write is not stored | `LoadingMain`; and oracle from stage 8, through the exact-value check |
| I12 | an entry not yet in the store has its write queued; after a flush, none is | sheet and oracle, from stage 8 |
| I13 | after a flush the cache and the store agree | oracle thread run, from stage 8 |
| I14 | no cycle among the dependencies | sheet, from stage 9 |
| I15 | every edge joins two live entries (so a cascade leaves no orphan: I17) | sheet, from stage 9 |
| I16 | under "skip", an eviction never takes a dependent with it | oracle, from stage 10 |
| I18 | a key is live in at most one level | oracle levels run, from stage 11 |
| I19 | an entry that leaves the levels is told | oracle levels run |
| I20 | a pinned entry is never evicted | oracle, from stage 12 |
| I21 | a refused put changes nothing | oracle, from stage 6 |
| I22 | no session sees another's uncommitted write | oracle sessions run, from stage 14 |
| I23 | after ROLLBACK the store is as it was | oracle sessions run |
| I24 | a commit is all or nothing | oracle sessions run |
| I25 | undo then redo leaves the state it found | oracle sessions run, from stage 15 |
| I26 | only committed changes can be undone | `UndoMain` (undo inside a transaction is refused) |
| I27 | replay of snapshot and log equals what was committed | oracle restart run, from stage 16 |
| I28 | a record is in the log before its change is visible | by construction (the journal is written under the lock); not checked by a run |

## What a unit does with a stage

A unit copies nothing blindly. It starts from the previous stage's folder, grows its own stage
on the page (a run that shows the need, then the one piece that serves it), and must arrive at
exactly the files in `design/stages/<its stage>/`. If growing it honestly leads somewhere else,
the unit stops and says so in its report; it does not ship a different shape.
