# Cross-cutting requirements: the checklist every prep answers

> Entry point for any new problem: `D:/LLD-trial/START-HERE-NEW-PROBLEM.md` (reading order, planning fixes, rulings).

Started 2026-09-24 on the learner's instruction, after a real round (a Heizen machine-coding brief:
Mini-Redis with TTL, transactions, a write-ahead log and sessions) showed the cache prep covering about
half of it. Kept OUTSIDE any one prep so every problem reads it. See `GAPS-AND-LEARNINGS.md` part C.

## How a prep uses it

1. **At planning (before Stop 1), every item below gets one of three answers**, in the prep's own
   plan: **APPLIES** (it becomes a value on an axis, gets a unit that teaches it, and is BUILT into
   the one product, not beside it), **TOLD** (named on a page with its reason, not built), or **OUT**
   (does not apply to this problem, with a one-line reason). No item is skipped silently.
2. **This list is a floor, never the target.** The prep's own research still enumerates to
   saturation. Anything it finds that is cross-cutting (would apply to other problems too) and is not
   below is ADDED here, with the prep and date that found it.
3. **Real briefs are the test.** Every machine-coding brief the learner meets goes into the brief
   bank at the bottom. A prep replays every brief in the bank, requirement by requirement, and marks
   each line "unit N" or "out, because…". A line no item below covers becomes a new item here.
4. **Once built, a concern is a property of the whole product** (the tower rule): every later stage
   keeps it and every later feature is written to hold it.

---

## The checklist (seeds; extend it)

### 1. State and data
- CRUD semantics: create vs update, what a missing key returns, what delete of a missing key does
- null and empty handling; input validation and its error contract
- value types, generics, serialization of keys and values
- versioning of records; schema or format evolution
- secondary indexes (find by value, by attribute), kept in sync on every write
- iteration and scanning; pagination; ordering guarantees
- bulk and batch operations (multi-get, multi-set), and whether they are atomic
- relations BETWEEN entries: dependencies (a DAG), cycle rejection on add, a topological order for
  recompute or cascade, eviction or deletion constrained by dependents (added 2026-09-28, Microsoft
  and Kotak cache rounds)
- classic DSA algorithms interviewers attach to this problem (topological sort, heap, trie,
  union-find, interval tree): list them from the bank and build the ones asked (added 2026-09-28)

### 2. Time
- expiry: TTL (absolute), TTI (sliding), per-entry vs global; lazy vs active removal; a heap of deadlines
- the clock: wall vs monotonic vs an injected clock for tests
- scheduling: delayed and periodic work, a scheduler or timer wheel
- timeouts, retries with backoff, deadlines on operations

### 3. Concurrency
- thread safety of the whole product, not one class
- lock choice: one lock, read-write lock (and when it is WRONG, e.g. a read that mutates), striping,
  lock-free reads
- atomic compound operations: check-then-act, put-if-absent, compare-and-set, increment
- optimistic concurrency (version check on write or commit) vs pessimistic locking
- deadlock: lock ordering, detection, the JVM's own report
- fairness, starvation, backpressure; bounded queues; executors and async work
- visibility (volatile, happens-before) and safe publication

### 4. Transactions
- atomic multi-step change: all or nothing
- BEGIN / COMMIT / ROLLBACK; savepoints
- isolation: what other sessions see before commit; read-your-own-writes inside the transaction;
  dirty, non-repeatable and phantom reads; the isolation level chosen and why
- nested transactions: an inner commit merges into its parent; an inner rollback
- optimistic validation at commit; conflicts and retry
- undo / redo / history (the command pattern), and undo of a derived value

### 5. Durability and recovery
- snapshots (synchronous SAVE, background snapshot)
- a write-ahead or append-only log, fsync policy, log compaction / truncation after a snapshot
- replay on restart; recovery after a crash mid-write; torn writes; checksums
- idempotent replay (applying the same log entry twice is harmless)
- a repository / storage seam: in memory, file, database

### 6. Distribution and consistency (TOLD for most in-process rounds, but asked)
- replication, sharding, consistent hashing, a node joining or leaving
- consistency models: strong, eventual, read-your-writes across nodes
- idempotency keys; at-most-once / at-least-once / exactly-once delivery
- ordering of events; conflict resolution (last-writer-wins, versions, vector clocks)
- leader election / consensus (named, rarely built)

### 7. Interfaces
- a command-line interface: parsing commands, errors for bad input, output format
- sessions / connections: per-client context (a session's open transaction, its identity)
- a service or REST adapter in front of the core; request / response types
- pub/sub, events and listeners (the observer), synchronous vs asynchronous delivery
- configuration at startup and changed at runtime

### 8. Observability
- counters and statistics (hit rate, latency, sizes), thread-safe
- logging, an audit trail of every change
- health checks; metrics exposed; tracing an operation end to end

### 9. Limits and resources
- capacity: count, bytes, per tenant; what happens when full (evict, refuse, block)
- rate limiting and quotas; memory bounds; an unbounded structure as a leak
- resize at runtime (grow is free, shrink must evict)

### 10. Failure handling
- the error contract: exceptions vs return values; what a caller can rely on after a failure
- partial failure in a multi-step operation; compensation
- a dependency that fails or is slow (a loader, a store, a listener that throws)
- graceful degradation, circuit breaking, fallbacks

### 11. Lifecycle
- start and stop; background threads owned and shut down; resources closed
- warm-up / preloading; draining work before shutdown

### 12. Security and multi-tenancy
- who may do what (authentication, access control per key or per tenant)
- isolation between tenants; per-tenant limits

### 13. Extensibility and design
- strategy seams for every axis with more than one value; plugins; a factory or builder
- the order of wrappers / decorators, and what changes when it changes
- the honest cost of adding a new value at each seam

### 14. Testing
- edge cases by name; an oracle replay; property-based / randomized operations checking invariants
- forced interleavings for races; fault injection for crashes and dependency failures

### 15. Integration (the whole product)
- every applicable item above working TOGETHER in one product, with one invariants sheet checked
  after every operation, and the order of steps inside the core operation written down
- the interactions between concerns forced on purpose (e.g. an expiry during an open transaction; a
  commit while a sweeper runs; replaying a log that contains TTLs)

---

## Variants: the deck

Every variant found (by research, a round, or the moves grid) goes into `D:/LLD-trial/VARIANT-DECK.md`
as a drill card; at planning a prep runs the deck's moves M1-M8 over its core entity and checks each
cell against the deck (added 2026-09-28).

## Added by research or by rounds (append here: item, section, which prep or round, date)

- transactions, write-ahead log, sessions, secondary index: the Heizen Mini-Redis brief, 2026-09-24
  (already folded into sections 4, 5, 7, 1 above).
- where transactions and undo are asked, by problem (question bank, 2026-09-25): full BEGIN / COMMIT /
  ROLLBACK only in the key-value store; undo / redo built in text editors, git-like version control,
  a bank with undo, history managers, calculators; hold-and-release in seat booking; saga / 2PC only
  talked. Details and companies: `GAPS-AND-LEARNINGS.md` J2.

## Brief bank (real machine-coding briefs; replay every one against every prep)

Re-scan the LIVE bank (`D:/LLD/career-switch-archive/24a-question-bank-dataset.tsv`) for rows new
since a prep's research snapshot before its rounds and at its end; row ids are not stable, so match
by text. (Added 2026-09-28: the Microsoft row below arrived after the cache's 2026-09-16 snapshot.)

1. **Heizen, problem statement 2: in-memory key-value store with transactions ("Mini Redis"), Java,
   2026-09-24.** Thread-safe, CLI. SET/GET/DEL in O(1) average; SET with a TTL in seconds, removed
   actively and lazily without blocking (e.g. an expiry heap); BEGIN/COMMIT/ROLLBACK per session,
   reads inside a transaction see its own uncommitted writes, other sessions see them only after
   COMMIT (A sets count 10; A: BEGIN, SET count 20, reads 20 while B still reads 10; A: COMMIT; then B
   reads 20); concurrent clients without races on reads, writes and commits; SAVE snapshot, or a
   background snapshot / write-ahead log, restored on restart. Stretch: nested transactions; a
   secondary index (keys by value). The brief's own suggested approach: a hash map under a read-write
   lock; lazy check plus an active purge thread over a min-heap; a per-session layer stack with
   buffered writes; the whole write-set applied under one write-lock acquisition; optimistic version
   validation on commit; a WAL appended on every mutation, SAVE snapshots and truncates, replay on
   restart; an inner commit merges into its parent layer; a value-to-keys index kept in sync on commit.
2. **Microsoft SDE-2 (L61/L62), LLD round, posted 2026-07, selected:** "design and implement an LRU
   cache that also maintains dependencies using topological sort." Same loop: a job scheduler LLD and
   a configuration management service. (Question bank, live copy; not in the cache's snapshot.)
3. **Kotak Mahindra Bank, 2026-04, ~1 hour coding round: "Smart Cache with Dependency-Aware
   Eviction":** items have dependencies; invalidating an item invalidates all its dependents;
   minimize total recomputation cost across access patterns (the candidate: a graph, DFS for each
   item's eviction impact, evict the least-impact item).
