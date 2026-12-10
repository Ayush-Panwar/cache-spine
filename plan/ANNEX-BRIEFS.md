# Annex: every brief in the brief bank, replayed line by line

Source: the brief bank in `D:/LLD-trial/CROSS-CUTTING-REQUIREMENTS.md` (17 briefs on 2026-10-02).
One row per requirement line. "here" names the unit that builds it or reps it; "out" gives the
reason. Briefs 1, 10, 11 and 14 were replayed again after the ruling of 2026-10-02 (the key-value track).

| brief | line | here | out, because |
|---|---|---|---|
| 1 Heizen | thread-safe | u04 | |
| 1 Heizen | a command line | u13 | |
| 1 Heizen | SET / GET / DEL in O(1) average | u01, u05 | |
| 1 Heizen | SET with a TTL in seconds | u03 | |
| 1 Heizen | removed actively and lazily, without blocking (an expiry heap) | u03, u04 | |
| 1 Heizen | BEGIN / COMMIT / ROLLBACK per session | u21 | |
| 1 Heizen | reads inside a transaction see its own writes; others after COMMIT | u21 | |
| 1 Heizen | concurrent clients without races on reads and writes | u04 | |
| 1 Heizen | without races on commits | u21 | |
| 1 Heizen | SAVE snapshot | u23 | |
| 1 Heizen | a background snapshot or a write-ahead log, restored on restart | u23 | |
| 1 Heizen | stretch: nested transactions | u21 | |
| 1 Heizen | stretch: a secondary index (keys by value) | u15 (card C12); u21 (the rep: in sync at commit) | |
| 1 Heizen | the suggested read-write lock over a hash map | u04 (run, and shown wrong for LRU, right for a plain map) | |
| 2 Microsoft | an LRU cache | u01 | |
| 2 Microsoft | that maintains dependencies | u09 | |
| 2 Microsoft | using topological sort | u09; cold in u19 | |
| 3 Kotak | invalidating an item invalidates all its dependents | u09 | |
| 3 Kotak | dependency-aware eviction | u10 | |
| 3 Kotak | minimise total recomputation cost | u10 (the least-impact victim) | |
| 4 PhonePe cache | put / get / remove | u01, u05 | |
| 4 PhonePe cache | a capacity with LRU eviction | u01 | |
| 4 PhonePe cache | read-through from a backing store on a miss; null if absent | u07, u08 | |
| 4 PhonePe cache | a configurable expire-after-access TTL | u03 | |
| 4 PhonePe cache | a configurable maximum size | u01, u06, u13 | |
| 4 PhonePe cache | a configurable write policy | u08 | |
| 4 PhonePe cache | bonus: sync loading | u07 | |
| 4 PhonePe cache | bonus: async loading | u07 (the rep) | |
| 4 PhonePe cache | bonus: other expiry strategies (after write, fixed duration) | u03 | |
| 4 PhonePe cache | bonus: refresh-after from the backing store | | told in u07, linked to `cache3` u39; one bonus line, no other row |
| 4 PhonePe cache | test cases: add / retrieve, missing keys, updates, removal, eviction at capacity | u01 (the oracle), u16 (G09) | |
| 5 PhonePe multilevel | levels L1..Ln of String key-value pairs | u11 | |
| 5 PhonePe multilevel | a maximum number of levels; start with 1 and grow | u11 | |
| 5 PhonePe multilevel | a fixed capacity per level | u11 | |
| 5 PhonePe multilevel | READ from L1 down until found | u11 | |
| 5 PhonePe multilevel | a value found lower is written into L1 | u11 | |
| 5 PhonePe multilevel | WRITE at L1; a full level evicts a pair into the next, cascading | u11 | |
| 5 PhonePe multilevel | at the last level, add a level | u11 | |
| 5 PhonePe multilevel | DELETE from every level | u11 | |
| 5 PhonePe multilevel | a pluggable eviction strategy; implement LFU | u02 | |
| 6 PhonePe times | each level has a capacity, a read time, a write time | u11 | |
| 6 PhonePe times | READ descends, then writes the value into all higher levels | u11 | |
| 6 PhonePe times | total time = the reads and writes attempted | u11 | |
| 6 PhonePe times | WRITE to all lower levels, stopping where the value matches | u11 (as a second write rule beside demotion; the page says the two briefs differ) | |
| 6 PhonePe times | STAT: filled / total per level | u11 | |
| 6 PhonePe times | STAT: average read and write time of the last 5 | u11 | |
| 6 PhonePe times | extension: storage change by level | | card C30 in u15, not built into the levels |
| 6 PhonePe times | extension: the cache manager as a library | u13 | |
| 6 PhonePe times | judged on modularity, extensibility, logic, concurrency | u11 (levels under threads), u14 | |
| 7 Flipkart levels | levels L1, L2, L3; levels can be added or removed | u11 (add); remove is the rep | |
| 7 Flipkart levels | each level: capacity, read time, write time, evictions | u11 | |
| 7 Flipkart levels | GET: L1 first; if found, propagate upward; else deeper | u11 | |
| 7 Flipkart levels | SET: add at L1 and proceed deeper; bounce back where already present | u11 | |
| 7 Flipkart levels | STATS: average read and write time of the last N; free capacity; eviction count | u11, u05 | |
| 7 Flipkart levels | demoable, complete, edge cases, modular, not monolithic | u20 (the hand-over round) | |
| 8 Cleartrip | add movies and users | | the domain model is not the cache's; u20's driver supplies a stand-in |
| 8 Cleartrip | L1: a per-user cache of recent searches, max 5, LRU | u13 (the manager: a cache per user), u11 | |
| 8 Cleartrip | L2: a global cache of popular searches, max 20, LFU | u11, u02 | |
| 8 Cleartrip | a primary in-memory store | u08 | |
| 8 Cleartrip | search L1, L2, then the store; update the caches | u11, u08 | |
| 8 Cleartrip | search by several fields; output tagged with the level found | u15 (card C36), u11 (the level in the result) | |
| 8 Cleartrip | bonus: hit counts per level and total searches | u11, u05 | |
| 8 Cleartrip | commands, including VIEW_CACHE_STATS and CLEAR_CACHE | u13 | |
| 8 Cleartrip | exceptions for invalid input | u01, u13 | |
| 8 Cleartrip | storage, cache management and search separate; unit tests | u13, u16 (G09) | |
| 9 Flipkart policy | a cache with insert, fetch, remove | u01, u05 | |
| 9 Flipkart policy | an eviction policy selectable at run time (LRU, time-based) | u02, u03 | |
| 9 Flipkart policy | explain the design: strategy + factory | u02, u14 | |
| 9 Flipkart policy | add a new eviction policy live | u02 (the rep) | |
| 10 Coinbase | part 1: get, set, delete, update | u01, u05 | |
| 10 Coinbase | part 2: scan keys; prefix search; contains search | u15 (card C11); ladder u18 | |
| 10 Coinbase | part 3: an optional TTL per key | u03; ladder u18 | |
| 10 Coinbase | part 3: the system state at a given timestamp | u15 (card C13); ladder u18 | |
| 10 Coinbase | part 4: undo and redo | u22; ladder u18 | |
| 10 Coinbase | earlier parts' tests re-run against later code | u18; the tower check in every stage | |
| 10 Coinbase | (2025-01) a key and a sub-key: all values, latest for a pair, delete either | u15 (card C37) | |
| 10 Coinbase | (2025-01) the value at a timestamp, per sub-key | u22 (the rep) | |
| 10 Coinbase | (2026-02) data persistence | u23 | |
| 11 Microsoft transactions | `begin()`, nested | u21 | |
| 11 Microsoft transactions | `get` through the layers | u21 | |
| 11 Microsoft transactions | `set` in the active transaction | u21 | |
| 11 Microsoft transactions | `count()` of permanent keys | u21 | |
| 11 Microsoft transactions | `commit()` saves all nested | u21 (as the second commit rule, beside merge-into-parent) | |
| 11 Microsoft transactions | `rollback()` discards the top level | u21 | |
| 11 Microsoft transactions | throwing with no active transaction | u21 | |
| 12 Microsoft senior | an LRU cache with TTL, with tests | u01, u03, u16 (G09) | |
| 12 Microsoft senior | how would you add concurrency | u04 | |
| 12 Microsoft senior | the LRU and its concurrency again, as pseudo-code | u14 (the spoken defence) | |
| 12 Microsoft senior | misses exceed hits: the size or the policy; what diagnosis | u05 (the rep, C27) | |
| 13 Amazon | an LFU cache with TTL | u02 + u03, on one cache | |
| 13 Amazon | every strategy that applies, ordered by priority | u03 (expired first), u12 rep (C04) | |
| 13 Amazon | (2026-03) LRU with per-entry TTL: get, put with a ttl, eviction plus expiry | u03 | |
| 14 Uber node | key-value storage | u01 | |
| 14 Uber node | LRU / TTL eviction | u01, u03 | |
| 14 Uber node | concurrency and locking | u04 | |
| 14 Uber node | read / write optimisation | u04 (which rules need a lock on a read; measured) | |
| 14 Uber node | a write-ahead log | u23 | |
| 15 Amazon types | a choice of cache type (LRU, LFU) | u02 | |
| 15 Amazon types | a choice of storage type (heap, disk, remote); new types addable | u15 (card C30) | |
| 15 Amazon types | (2024-11) several eviction policies; a cache-manager design | u02, u13 | |
| 15 Amazon types | (2024-11) DTO mappers for an operational interface | | not a cache concern; named in u13 as the adapter's job |
| 16 Uber expiring | get, set, expire-after-x-minutes | u03 | |
| 16 Uber expiring | optimise space while deleting expired keys | u03 (the heap's stale pairs), u04 (the sweeper) | |
| 16 Uber expiring | concurrent requests, coded | u04 | |
| 16 Uber expiring | (2025-05) an expiring counter: put, count per key, total | u16 (card C33) | |
| 16 Uber expiring | (2025-05) stale timestamps discarded | u16 (card C33) | |
| 17 Confluent | get, put | u01 | |
| 17 Confluent | entries added expire | u03 | |
| 17 Confluent | `getAverage()`; and LRU + TTL + average at once | u03 (the rep, C28) | |
