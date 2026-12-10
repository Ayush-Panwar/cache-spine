# Annex: the cross-cutting checklist, every item answered

Source: `D:/LLD-trial/CROSS-CUTTING-REQUIREMENTS.md` as it stands on 2026-10-02 (sections 1 to 15,
and the items added from the delta). One row per item. APPLIES = built into the one product, in the
unit named. TOLD = said on the page named, with its reason, not built. OUT = not a cache's, with
the reason. Updated by the ruling of 2026-10-02: the key-value track (u21 to u23) is built here.

| # | section | item | answer | where, or why |
|---|---|---|---|---|
| 1 | 1 State | CRUD semantics: create vs update, a missing key, delete of a missing key | APPLIES | u01 (create, update, a miss); u05 (remove) |
| 2 | 1 State | null and empty; input validation and its error contract | APPLIES | u01 (null refused, the miss is not a value); u13 (the builder refuses a nonsensical stack) |
| 3 | 1 State | value types, generics, serialization | APPLIES | u01 (generic key and value); serialization TOLD in u15 (card C30) |
| 4 | 1 State | versioning of records; format evolution | TOLD | u15 (card C13 gives each write a version); format evolution: a cache holds no format of its own |
| 5 | 1 State | secondary indexes kept in sync on every write | APPLIES | u15 (cards C11, C12), kept in sync on every write AND every exit |
| 6 | 1 State | iteration, scanning, pagination, ordering | APPLIES | u15 (card C11 prefix scan; C35 the n-th item); pagination TOLD there |
| 7 | 1 State | bulk and batch operations, and whether atomic | TOLD | u07, linked to `cache3` u39 (one load for many keys); no delta row asks it of a cache |
| 8 | 1 State | relations between entries: a DAG, cycle rejection, topological order, eviction by dependents | APPLIES | u09, u10 |
| 9 | 1 State | classic DSA structures attached to this problem | APPLIES | topological sort u09; heap u03; trie card C11; count-min sketch u12. Union-find, interval tree: no cache row |
| 10 | 1 State (added) | a derived value over the live entries, correct on every exit | APPLIES | u03 rep (C28 average); u04 rep (C31 random); the funnel u05 |
| 11 | 1 State (added) | a key that is a query: a canonical immutable key | APPLIES | u15 (card C36) |
| 12 | 1 State (added) | no inbuilt library: derive the structure | APPLIES | u01 (the list and the map-to-node are written by hand); the hash table itself TOLD |
| 13 | 2 Time | expiry: TTL, TTI, per entry vs global; lazy vs active; a heap | APPLIES | u03 |
| 14 | 2 Time | the clock: wall, monotonic, injected | APPLIES | u03 (injected; why monotonic) |
| 15 | 2 Time | scheduling: delayed and periodic work, a timer wheel | APPLIES | u04 (the sweeper thread, periodic); the timer wheel TOLD, `cache3` u38 |
| 16 | 2 Time | timeouts, retries with backoff, deadlines | TOLD | u07 (a loader's timeout and retry are the loader's; said with the failing-load run) |
| 17 | 3 Concurrency | thread safety of the whole product | APPLIES | u04, and held by u05 to u13 |
| 18 | 3 Concurrency | lock choice: one lock, read-write (and when wrong), striping, lock-free reads | APPLIES | u04 (one lock built; read-write run and shown wrong; striping run as a branch); lock-free reads TOLD, `cache3` u38 |
| 19 | 3 Concurrency | atomic compound operations | APPLIES | u04 (`putIfAbsent`, `replace`, `compute`) |
| 20 | 3 Concurrency | optimistic vs pessimistic | APPLIES | u07 (a version check rejects a load a write overtook) |
| 21 | 3 Concurrency | deadlock: ordering, detection, the JVM's report | APPLIES | u05 (a listener under the lock, the JVM's report); u11 (lock order across levels) |
| 22 | 3 Concurrency | fairness, starvation, backpressure, bounded queues, executors | TOLD | u04 (a fair lock and what it costs: Confluent's starvation question); u08 (the write-behind queue is bounded: APPLIES there) |
| 23 | 3 Concurrency | visibility and safe publication | APPLIES | u04 (what the lock publishes; the statistics read) |
| 24 | 4 Transactions | atomic multi-step change | APPLIES | u06: a refused `put` changes nothing (decide, then mutate); u10: a cascade is all or nothing |
| 25 | 4 Transactions | BEGIN / COMMIT / ROLLBACK; savepoints | APPLIES | u21 (a nested BEGIN is the savepoint) |
| 26 | 4 Transactions | isolation between sessions | APPLIES | u21 (read-your-own-writes; others after COMMIT; the level chosen is said and run) |
| 27 | 4 Transactions | nested transactions | APPLIES | u21 (Heizen's merge-into-parent and Microsoft's commit-all, both run) |
| 28 | 4 Transactions | optimistic validation at commit | APPLIES | u21 (a version check at commit; the conflict and the retry forced) |
| 29 | 4 Transactions | undo / redo; undo of a derived value | APPLIES | u22 |
| 30 | 5 Durability | snapshots | APPLIES | u23 (SAVE; a background snapshot as the rep) |
| 31 | 5 Durability | a write-ahead log, fsync, compaction | APPLIES | u23 (the log, truncation after a snapshot; the fsync policy is said with its trade) |
| 32 | 5 Durability | replay, recovery, torn writes | APPLIES | u23 (a crash forced mid-write; a checksum on each record); u08 (the write-behind queue lost) |
| 33 | 5 Durability | idempotent replay | APPLIES | u23 (the log replayed twice gives the same state) |
| 34 | 5 Durability | a repository seam: memory, file, database | APPLIES | u08 (`repository/Store`) |
| 35 | 6 Distribution | replication, sharding, consistent hashing, a node joining | TOLD | u13, 5 minutes spoken; `cache3` u36, u37 |
| 36 | 6 Distribution | consistency models | TOLD | u13 |
| 37 | 6 Distribution | idempotency keys; delivery guarantees | TOLD | u08 (the write-behind queue is at-least-once) |
| 38 | 6 Distribution | ordering of events; conflict resolution | TOLD | u08 (two writers in two orders is forced on one node; across nodes told) |
| 39 | 6 Distribution | leader election, consensus | OUT | not a class design; named in u13's spoken answer only |
| 40 | 7 Interfaces | a command line: parsing, errors, output | APPLIES | u13 |
| 41 | 7 Interfaces | sessions: per-client context | APPLIES | u21 (a session owns its open transaction) |
| 42 | 7 Interfaces | a service or REST adapter, request and response types | TOLD | u13 (the manager is the facade an adapter would call; DTO mappers named) |
| 43 | 7 Interfaces | events and listeners, sync vs async | APPLIES | u05 |
| 44 | 7 Interfaces | configuration at startup and at run time | APPLIES | u13 (the builder); u02 (the rule), u06 (the budget), u11 (levels) at run time |
| 45 | 8 Observability | counters and statistics, thread-safe | APPLIES | u05 |
| 46 | 8 Observability | logging, an audit trail | TOLD | u05 (the listener is where an audit trail attaches) |
| 47 | 8 Observability | health checks, metrics exposed, tracing | TOLD | u05 |
| 48 | 8 Observability (added) | diagnosis: which counter tells one cause from another | APPLIES | u05 rep (C27) |
| 49 | 8 Observability (added) | statistics over a window, per level | APPLIES | u11 |
| 50 | 9 Limits | capacity by count, bytes, per tenant; when full: evict, refuse, block | APPLIES | u01 (count), u06 (bytes, refuse), u13 rep (per tenant); block TOLD in u06 |
| 51 | 9 Limits | rate limiting, quotas, memory bounds, an unbounded structure as a leak | APPLIES | u03 (the heap's stale pairs are bounded); u07 (the in-flight map empties); rate limiting OUT, its own prep |
| 52 | 9 Limits | resize at run time | APPLIES | u06 rep |
| 53 | 9 Limits (added) | levels: promote, demote, grow or remove a level | APPLIES | u11 |
| 54 | 10 Failure | the error contract; what a caller may rely on after a failure | APPLIES | u06 (after a refused put: nothing changed); u07; u08 |
| 55 | 10 Failure | partial failure in a multi-step operation; compensation | APPLIES | u08 (the store write fails after the cache write, or before); u10 (cascade) |
| 56 | 10 Failure | a dependency that fails or is slow | APPLIES | u07 (loader), u08 (store), u05 (listener) |
| 57 | 10 Failure | degradation, circuit breaking, fallbacks | TOLD | u07 (serve the old value on a failed load; a breaker named) |
| 58 | 11 Lifecycle | start and stop; threads owned and shut down | APPLIES | u04 (the sweeper is owned and closed); u08 (the write-behind worker drains) |
| 59 | 11 Lifecycle | warm-up; draining before shutdown | APPLIES | u08 (drain); warm-up TOLD in u13 |
| 60 | 12 Security | who may do what | OUT | no cache row; an adapter's concern |
| 61 | 12 Security | isolation between tenants; per-tenant limits | APPLIES | u08 rep (namespaces, C23); u13 rep (C25) |
| 62 | 13 Design | strategy seams for every axis; a factory or builder | APPLIES | u02, u13; the seam-and-cost table |
| 63 | 13 Design | the order of wrappers and what changes with it | APPLIES | u12, u13 |
| 64 | 13 Design | the honest cost of a new value at each seam | APPLIES | every stage's recorded diff; u13's table |
| 65 | 13 Design (added) | a strategy swapped live; a second seam; a manager of named instances | APPLIES | u02 (swap), u15 (C30, the second seam), u13 (manager) |
| 66 | 14 Testing | edges by name; an oracle; randomized operations checking invariants | APPLIES | every stage's oracle |
| 67 | 14 Testing | forced interleavings; fault injection | APPLIES | u04, u05, u07, u08, u11 |
| 68 | 14 Testing (added) | unit tests written in the round; test-first | APPLIES | u16 (card G09) |
| 69 | 15 Integration | everything working together, one sheet, the order of steps written down | APPLIES | the whole spine; u13 |
| 70 | 15 Integration | interactions forced on purpose | APPLIES | the 21 in `PLAN.md` section 11 |
| 71 | 15 Integration (added) | the staged round; one configurable product | APPLIES | u18; u13 |
