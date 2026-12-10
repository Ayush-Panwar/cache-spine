# The delta: live question bank against the frozen snapshot (2026-10-02)

What the cache prep `cache3` never saw. Its research counted
`cache3/research/bank/corpus-snapshot-2026-09-16.tsv` (752,439 rows). The live bank
`D:/LLD/career-switch-archive/24a-question-bank-dataset.tsv` now has 765,957 rows. This file lists
every live row whose question TEXT is absent from the snapshot and that mentions a cache-family
term, what each one asks clause by clause, and whether `cache3` covers it.

## 1. The scripts and the counts

| file | what it does |
|---|---|
| `research/delta.js` | streams both files; key = column 3 lower-cased, non-alphanumerics collapsed; keeps live rows whose key is not in the snapshot and that match a family pattern; writes `delta-rows.tsv` and `delta-counts.txt` |
| `research/classify.js` | labels each delta row A / B / C after all were read; writes `delta-classified.tsv` |
| `research/delta-readable.txt` | the 505 rows as read (one header line, one text line each) |

Run: `node research/delta.js` then `node research/classify.js`. JavaScript's `\b` is a true word
boundary, so the awk `\b` trap does not apply; every pattern is inlined where it is used.

Counts (from `research/delta-counts.txt`, produced by the run):

| count | value |
|---|---|
| snapshot rows | 752,439 |
| live rows | 765,957 |
| live rows whose text is absent from the snapshot | 13,518 (13,515 distinct texts) |
| of those, rows with a cache-family term | **505** (505 distinct texts) |
| by family (a row can be in several) | cache 385, LRU/LFU/MRU 236, Redis 56, TTL/expiry 54, key-value 45, evict 39, memcache 3 |

Controls, same run:

| control | result |
|---|---|
| 1 positive, same matcher: rows with `\bjava\b` | snapshot 16,908, live 17,386 (non-zero, and live is larger) |
| 2 positive, family matcher: family rows | snapshot 3,954, live 4,459 |
| 3 known new row: delta texts with "lru" and "topological" | 7 (must be at least 1; row 142 is the Microsoft row) |
| 4 negative: delta texts that ARE in the snapshot | 0 (must be 0) |
| magnitude check | 505 of 13,518 new rows = 3.7%; the snapshot's own rate is 3,954 of 752,439 = 0.5%. The delta is richer in cache rows because the new rows are mostly full re-reads of Amazon, Uber, Confluent, Visa and Microsoft pages (the texts say "read in full and compared side by side with the bank"). |

What the delta is, and is not: the 13,518 rows are newly INGESTED, not newly ASKED. Most are dated
2022 to 2026; many replace a "thin extract" the bank held before. So a delta row can describe an
interview older than the snapshot. It still counts: `cache3` could not have read it.

The classes, after reading all 505 (`delta-classified.tsv`):

| class | rows | what |
|---|---|---|
| A | 130 | a cache or key-value prompt with clauses worth keeping line by line (sections 2 and 3) |
| B | 202 | a bare "implement / design an LRU / LFU / a cache", no further clause (158 are Amazon) |
| C | 173 | incidental: caching inside another system's design, Redis as a tool, an OA link that "expires" |

Class B is all covered by `cache3` u01 (LRU, stage-01-lru) and u08 (LFU, stage-06-lfu). It confirms
the opening and the rank-1 pivot; it adds no variant. Class C adds none.

## 2. The full briefs (every clause on its own line)

Coverage names the `cache3` unit and stage. "none" means no unit builds or tells it.

### D1. Microsoft SDE-2 (L61/L62), posted 2026-07, LLD round (R2), selected. Row 142
- design and implement an LRU cache: u01
- that also maintains dependencies: u34 partial (stage-29-lease: `add(child, parent)`, drop on change)
- using topological sort: **none**
- same loop: a job scheduler LLD (R6); a configuration management service (R7)

### D2. Microsoft Senior SWE (L63/L64), Azure Storage, 2026-03, DSA round then a hiring-manager round. Row 169
- implement an LRU cache with TTL (working code, tests passed): u19 (stage-16-ttl)
- how would you add concurrency: u26 (stage-22-locked), a separate wrapper, not on the TTL cache
- the LRU again as pseudo-code, and its concurrency again: u26
- if misses exceed hits, how do you tell whether the SIZE or the eviction POLICY is the problem; what diagnosis would you do: **told only in pieces** (u09 measures rules on workloads; u12 has a ghost list; no unit answers the question)

### D3. Amazon SDE 3, 2026-07, LLD round (multi-company post). Row 144
- an LFU cache: u08
- with TTL: u19, but never combined with LFU on one cache (pairwise grid, `combos.tsv`)
- the candidate's design: one context holding every eviction strategy that applies (LFU, TTL), candidates ordered by policy priority: u45 partial (PE-LRU: expired, then priority, then LRU)

### D4. Amazon SDE-2, 2026-03, round 4 (coding). Row 172
- an LRU cache with per-entry TTL: u19
- `get`, `put` with a ttl: u19
- LRU eviction plus expiry, both implemented, complexity discussed: u19 to u21

### D5. Uber L4, Bangalore, posted 2024-06, DSA round 1. Row 455
- a cache with get, set and expire-after-x-minutes: u19
- optimise space while deleting expired keys: u21 (stage-18-removal: sweeper, heap)
- follow-up: concurrent requests, coded in the remaining time: u26, on a separate wrapper

### D6. PhonePe SDE-3, 2024-11, machine coding (one-day take-home). Row 306
- a high-performance in-memory cache with put, get, remove: u01, u23
- capacity and LRU eviction: u01
- read-through from a backing store on a miss; null if absent: u29, u31 (separate wrappers)
- configurable expire-after-access TTL: u20 (stage-17-expiry, idle expiry)
- configurable maximum size: u22
- configurable write policy: u31, u32 (write-through, write-behind, write-around)
- bonus: sync and async loading: u29 sync; async loading **none**
- bonus: other expiry strategies (after write, fixed duration): u19, u20
- bonus: refresh-after a duration from the backing store: u39 (stage-34-ahead)
- test cases given for add/retrieve, missing keys, updates, removal, eviction at capacity: u02
- as ONE configurable product: **none** (`CacheBuilder` builds only a plain `BasicCache`)

### D7. PhonePe SDE (2 to 5 years), machine coding; two rows, one question (posted 2025-11; GfG undated). Rows 450, 491
- a multilevel cache, L1 (top) to Ln; each level stores String key-value pairs: u35 partial (two fixed tiers: memory, disk)
- config: a maximum number of levels; the system starts with 1 level and grows: **none**
- a fixed capacity per level, which may differ by level: u35 (per-tier sizing)
- READ starts at L1 and goes deeper until found or the last level: u35
- a value found lower is also written into L1, following the write behaviour: u35 (promotion on hit)
- WRITE starts at L1; if a level is full, evict a pair and write it to the next level, cascading: **none** (no demotion)
- at the last level, add a new level for the evicted pair: **none**
- DELETE removes the key from every level: u35 (remove from both)
- the eviction strategy is pluggable; implement LFU: u05, u08

### D8. PhonePe Software Engineer, Pune, 2024-11, machine coding (24-hour take-home), offer. Row 494
- a multi-level cache L1..Ln, each level with a capacity, a read time and a write time: u35 partial; times **none**
- READ starts at L1 and descends until found, then writes the value into all higher levels: u35 partial
- total time = the sum of the reads and writes attempted: **none**
- WRITE starts at L1 and writes to all lower levels, stopping where the value already matches: **none**
- STAT: each level's filled / total; average read time of the last 5 reads; average write time of the last 5 writes: u24 partial (counters, no window)
- extension: storage change by level: **none**
- extension: the cache manager as a library: **none**
- extension: more STAT data: u24
- judged on modularity, extensibility, logic, concurrency: u46; concurrency not on the tiers

### D9. Flipkart SDE-2 (3.5 years), machine coding, 90 minutes (GfG, undated). Row 490
- a system with multiple cache levels (L1, L2, L3): u35 partial
- levels can be added or removed: **none**
- each level has its own capacity, read time, write time and evictions: u35 partial
- GET key: start at L1; if found, propagate the value upward; else go deeper: u35
- SET key: check L1, add if absent and proceed deeper; if already in a deeper level, bounce back from there: **none**
- STATS: average read time of the last N operations; average write time of the last N; free capacity; total eviction count: u24 partial
- demoable, functionally complete, edge cases, modular, extensible, not monolithic: u43, u49

### D10. Cleartrip (Flipkart) SDE-1, posted 2025-01, machine coding, Java only: "ZipReel". Row 297
- add movies (id, title, genre, year, rating) and users (id, name, preferred genre)
- L1: a per-USER cache of recent searches, max 5, LRU: **none** (no per-user cache)
- L2: a global cache of popular searches, max 20, LFU: u08, u35 partial
- a primary in-memory store: u31
- search L1, then L2, then the store, and update the caches: u35 partial
- search by title, genre, year, or genre + year + minimum rating; output tagged with the level it was found at: **none** (the cache key is a query)
- bonus: hit counts per level and total searches: u24, u35 (`memoryHits`, `diskHits`)
- commands ADD_MOVIE, ADD_USER, SEARCH, SEARCH_MULTI, VIEW_CACHE_STATS, CLEAR_CACHE: u41 partial (a command loop, other commands)
- exceptions for invalid ids, duplicates, invalid parameters: u23
- storage, cache management and search kept separate; unit tests good to have: u43

### D11. Amazon SDE-2 (L5), Hyderabad, posted 2025-06, LLD round. Row 238
- LLD: a multi-level cache system: u35 partial
- basic design patterns: u46
- (same loop, bar raiser: LFU cache: u08)

### D12. Flipkart SDE-2 backend, 2024-06, machine coding (30 min questions, 90 min build). Row 329
- a cache with insert, fetch, remove: u01, u23
- the eviction policy is selectable AT RUN TIME (LRU, time-based, and so on): u05, u06 choose at BUILD time; a swap on a live cache **none**
- judged by: run the code; explain the design (strategy + factory): u06, u07
- **add a new eviction policy live, in the evaluation**: u06 (a rule is one new file), never timed

### D13. Flipkart SDE-2, 2024-07, machine coding (2 hours). Row 320
- a cache management system supporting different eviction policies, such as time-based and data-based: u05, u19
- 30 minutes for requirements and doubts, 90 to code: u43
- then a 30-minute review: design principles, SOLID, follow-ups that change some requirements: u46, u45

### D14. Amazon SDE II, Arlington, posted 2023-10, OOD round. Row 364
- implement a cache with a choice of cache TYPE (LRU, LFU): u05, u08
- and a choice of STORAGE type (heap, disk, remote): **none** as a seam (u35 has a disk tier; u31 a backing store)
- the ability to add new storage types and new cache types: u06 for rules; storage **none**

### D15. Amazon SDE-1, India, 2024-11, LLD round. Row 457
- an LFU cache built as an end-to-end product for a client: u08
- various eviction policies: u05, u06
- DTO mappers for an operational interface (API calls): **none**
- modelled on popular cache designs like Redis: u41
- then pushed toward a cache-MANAGER design: **none**

### D16. Amazon SDE2, posted 2022-06, LLD round. Row 401
- design a cache system; not distributed: u01
- an eviction policy: yes: u05
- API: `get(key)` returns the value or an error; `set(key, value)`: u23 (miss semantics)
- machine coding expected at the end: u47

### D17. Amazon, posted 2022-06, system design: a distributed cache shared across services. Row 402
- how do services talk to the cache service for inserts and deletes: u42 (the discussion round)
- service A stores accountNumber to Profile, service B stores accountNumber to transactions, under the SAME key; both must be kept as separate entries: **none** (namespaces)

### D18. Uber backend SDE-2, 2026-02, HLD round: "an in-memory cache like Redis on a single node". Row 153
- key-value storage: u01
- LRU / TTL eviction: u01, u19
- concurrency and locking: u26, u27
- read / write optimisation: u38 (buffered reads)
- a write-ahead log: **none** (durability of the cache itself)
- (CAP was off-track for a single node)

### D19. Meta E4, Bangalore, posted 2025-11, screening online assessment. Row 23
- a staged assessment, 4 to 5 stages: **the ladder format, none**
- each stage adds conditions and unit tests
- building a cache for a database (map + LRU knowledge): u01, u31

### D20. Coinbase, CodeSignal, 90 minutes, four parts unlocked one after another. Rows 311 (L5, 2024-10), 316 (SDE3, 2024-09), 176 (2026-02)
- part 1: a data structure with get, set, delete, update on key-value pairs: u01, u23
- part 2: scan keys; prefix search; contains search: **none**
- part 3: an optional TTL per key: u19
- part 3: return the system state at a given timestamp: **none**
- part 4: undo and redo: **none**
- 2026-02 card: an in-memory database with data persistence and edge cases: **none**
- earlier parts' tests re-run against later code, so design for extension: the ladder format, **none**

### D21. Coinbase IC4, India, 2025-01, CodeSignal. Row 295
- a key-value store with two keys (a key and a sub-key) over 4 levels
- return all values of key1: **none**
- latest value for (key1, sub-key1): **none**
- the value at a timestamp: **none**
- delete a key; delete a sub-key: **none**

### D22. Microsoft SDE2, 2024-06, Codility online assessment (70 minutes). Row 330
- a Java in-memory database transaction simulator
- `begin()`, which supports nested transactions: **none**
- `get(key)` checks the innermost active transaction, then outer ones, then permanent storage, else null: **none**
- `set(key, value)` overrides within the active transaction: **none**
- `count()` of permanently stored keys: **none**
- `commit()` saves all active nested transactions permanently and ends them: **none**
- `rollback()` discards the current top-level transaction: **none**
- only begin, count and get may be called with no active transaction; the others throw `NoActiveTransactionException`: **none**

### D23. Rippling, transactions on a store or "cache system". Rows 354 (L7, 2024-02), 147 (SDE 2, 2026-06)
- 2024-02: an in-memory key-value store, starting with save and delete: u01
- later adding commit and rollback: **none**
- 2026-06: the candidate flags "a commonly asked cache-system question with multi-operation transactions, commit, rollback, delete" (not asked to them): **none**

### D24. Confluent Senior SWE: an expiring store with an aggregate. Rows 424 (2022-01), 287 (2025-03), 119, 437, 439, 440 (undated), 225 (2025-07), 438
- a data structure with get, put: u01
- entries added expire: u19
- `getAverage()` (or a sum) over the entries: **none** (an aggregate over the LIVE entries)
- 2025-07: a window of millisecond size; get and set both evict expired nodes; a queue plus a map, or a TreeMap plus a doubly linked list: u21
- row 439: an LRU cache with TTL and average, all three at once: **none** as one product
- mostly running code, and a discussion of the choices

### D25. Confluent, Uber, Coinbase, Amazon: a value as of a time. Rows 69, 435, 440 (Confluent), 125 (Uber, posted 2023-10), 486 (Amazon new grad)
- store several values per key at different timestamps: **none**
- return the latest value at or before a given timestamp: **none**
- Amazon: return the value NEAREST a timestamp: **none**
- Amazon: handle timestamps arriving out of order: **none**

### D26. Amazon SDE-2 (L5), Seattle, onsite "coding 2" (posted 2025-03). Row 191
- design a cache for a search system that can have filters: u01
- key determination (what is the key when the query has filters): u04 partial (key equality, a mutated key)
- insert strategy; retrieval strategy; eviction strategy: u05
- a HashMap plus a doubly linked list: u01
- (same loop: a Package and PackageManager that installs dependencies in order, by DFS)

### D27. Uber: a store with a random pick. Rows 393 and 464 (2022-08, "a cache for Uber"), 462 (posted 2022-11), 150 (2026-06), 378 (2022-11), 454
- a cache with add key-value, remove, get by key: u01
- get a RANDOM key-value pair; every operation O(1): **none** as an operation (u06 has a Random eviction rule)
- made generic (a template class): u01
- follow-up on concurrency: u26

### D28. Microsoft SDE-2 (L61), Hyderabad, 2025-10, round 3 (HLD + LLD, 75 minutes). Row 199
- a distributed LRU cache with constant-time operations: u01, u36
- design and WRITE UNIT TESTS; explain a TDD approach: u02 partial (an oracle and five edges; no test-first rep)
- the HLD with diagrams, then the LLD: u42, u48
- scalability, performance, concurrency, extensibility: u27, u46

### D29. Microsoft SE-2, 2025-01, DSA + LLD round. Row 301
- a thread-safe key-value store WITHOUT inbuilt libraries; put, get, delete: u26 partial (the lock); the hash table itself **none**
- the hash function and separate chaining, in working code: **none**
- thread safety through a reader-writer class used by the store: u25 (why a read lock is wrong for LRU, right here)

### D30. Ixigo SE-1, Gurugram, 2024-11, hiring-manager round (70 minutes). Row 8
- implement an LRU cache in Java only: u01
- two controller classes (Address and User) that USE the cache: **none**
- make the cache generic, so a configuration class returns LRU or LFU behaviour from an input: u07 (the builder, a rule by name)

## 3. The shorter class A rows

One line per clause; grouped by what they add.

**The core, probed (shape, edges, quality).** All covered by u01 to u04 unless said.
- Row 60, Amazon intern, 2025-02: LRU, brute force to optimal; then "no extra space": u03 (the wrong shapes)
- Row 31, Amazon SDE I, 2025-08, bar raiser: a recently-opened-files list (LRU-style add / delete / access); a deque first; then redo with a SINGLY linked list: u03
- Row 257, Amazon, 2025-06: design LRU; "why not evict from the front of the list": u01
- Row 115, Amazon intern OA, 2021-11: LRU, only `get()` required: u01
- Rows 49, 62, 63, 81, 101, 110, 283, 436: "a variation of LRU", "with extra features", "optimise one method assuming the other is rare": u45 partial (the pivots)
- Row 443, Amazon SDE-2 bar raiser: LRU with interfaces and generics for any key and value type: u01, u05
- Row 446, Amazon SDE: LRU as production-level code in one go, every line explained; then "make it more modular"; then find the bugs in your own code: u47
- Row 143, Visa Staff, 2026-07: LRU as complete working code AND a system design, in 45 minutes: u42
- Row 266, Amazon L5, 2025-05: LLD of a network request cache; the candidate named LRU and never wrote it, "the core of any cache LLD": u01
- Row 228, Amazon SDE II, 2025-07, "clean code" round: given a cache INTERFACE, implement two variations; then refactor the logic both share: u05, u06 (the seam); the refactor rep **none**
- Row 431, LinkedIn AI Engineer, 2025-12, AI-assisted round: an LRU cache with an AI tool, refined; then add a validation method for keys; the interviewer kept adding features: u23 partial (null policy); the format **none**
- Rows 372 (Flipkart, 2023-02), 108 (Amazon, 2022-03), 403: LRU, then "twisted to" LFU: u08
- Row 37, Razorpay OA, 2025-06: LFU; ties broken by the SMALLEST KEY: u08 partial (LRU tie-break built; another tie-break is a comparator)
- Rows 194, 208 (Amazon, 2025-11, 2025-09): a cache with pluggable eviction strategies; implement one end to end: u05
- Row 140, Tripjack SDE1, 2026-08: a customized LRU cache class; Redis eviction strategies: u01, u17
- Row 432, Microsoft L65, 2026-03: LRU on the whiteboard; eviction strategies and caching trade-offs: u09, u46
- Rows 298, 299 (Microsoft, 2025-01): an image-serving library with retries, caching strategies and a CUSTOM eviction policy; a "custom cache design" with follow-ups: u05, u30
- Row 146, Amazon intern, 2026-07: a custom data structure with strict time-based constraints, dynamic eviction policies and Set-based lookups: u19, u05

**Threads.**
- Row 17, Confluent SDE, on campus: a thread-safe LRU with put, get and `size()`; concurrent `size()`; thread STARVATION, solved with a semaphore; reader-writer variants: u26 (a semaphore as a mutex), u25; starvation / fairness **none**
- Row 341, Amazon SDE-II, 2024-04: LRU, then make it thread-safe (ideas only): u26
- Row 414, Amazon, 2022-04: "an internal cache for multi-threading to use": u26
- Row 453, Uber SDE-2, 2024-09, LLD: a leaderboard; then caching; then thread safety: u26
- Row 413, Amazon SDE2, 2022-05: review given code: multi-threaded, unbounded, range storage keyed by expiry date: u21, u25
- Rows 2, 198, MongoDB Senior, 2025-10: design a CONCURRENT expiring queue: u21 + u26, never together

**Expiry without a capacity (a set, a counter, a window).** Mechanism in u19 to u21; none of these shapes is built.
- Rows 386, 405, 44, 465 (Amazon, 2022 to 2025): a set whose members have an (optional) expiry and delete themselves; "unbounded set with expiration" (one candidate: a thread-safe cache with a background expiration process)
- Row 343, Uber SDE II, 2024-04: a class that tracks when elements are entered and removes them once expired
- Row 244, Uber L5A, 2025-05, machine coding: an expiring counter: `put_element(k)`, `get_element_count(k)`, `get_total_elements()`; entries expire after t seconds; the interviewer wanted stale timestamps DISCARDED as in production (the candidate was marked no-hire for keeping them)
- Row 193, Uber L4, 2025-11, LLD: a TTL structure receiving (key, timestamp) in increasing order: count all active keys; active count per key; CRUD
- Row 126, Uber onsite, posted 2023-03: a metric collector: `add(name)`; count within the last 100 seconds; a linear read was "not efficient enough"
- Row 433, Meesho SDE-1 OA: entries with an insertion time and a lifespan; for each query time, count the entries still active
- Rows 155 (Juspay, 2026-06), 412 (Amazon, 2022-05): a key-value store where each pair has a TTL and is deleted automatically: u19, u21
- Row 16, HDFC Golang, 2026-07: a TTL cache with an HTTP server; cache write strategies; eviction policies; preventing a cache stampede: u19, u31, u29
- Row 237, Amazon SDE 2, 2025-06: LLD of a DNS resolver with a health check; follow-up: TTL and fast reads: u19
- Row 485, Amazon L5, posted 2022-04: hubs in a circular list; follow-up: hubs with a time-to-expire that auto-remove (the candidate was stumped)
- Row 45, Amazon SDE II, 2025-04: Logger Rate Limiter; "try a different data structure": a hash map plus a doubly linked list that evicts expired messages before each new one

**Disguised openings.** u45 builds two (stage-37-pivots); these shapes are new.
- Rows 331 (2024-06), 465 (2024-09), 406 (2022): record a visit; return the FIRST user who visited only once (the oldest login seen once); follow-up: the first N such users; O(1) hinted
- Row 187, Amazon SDE 2, 2026-01: the most recent user with the LOWEST login frequency (LFU-like)
- Row 461, Amazon SDE-2, posted 2024-10: the count of users with the fewest logins in the past 24 hours, all operations O(1) (frequency buckets plus a window)
- Rows 195 (2025-11), 452 (2025-01), 427 (2021-12): the last 10 files processed; recently viewed items with a limit set at construction
- Row 475, Amazon, 2022: an LRU-like structure that can also retrieve the n-th item received
- Row 476, Amazon SDE-2, 2022: "a cache returning the N most recent requests, each with a size"
- Row 472, Amazon phone, 2022: an ordered key-value store that keeps INSERTION order, derived, not `OrderedDict`: u04 partial (LinkedHashMap)
- Row 416, Amazon intern, 2022-03: a Sandbox class (constructor, add, put by criteria) "most similar to an LRU cache"
- Row 27, Amazon SysDE, 2025-10: a timestamped stream keeping the last k minutes; return false if already in the window

**Loading and stores.**
- Row 422, Amazon SDE1, 2022-01: a cache that looks up a response and, if missing, stores and returns it: u29
- Row 38, Uber SDE 2 frontend, 2025-06: `memoize()` for multiple and nested arguments through a trie inside a Map; cache invalidation: u29 partial; the key as a path **none**
- Row 352, BitGo E3, 2024-02, machine coding: fetch paginated results from external APIs; store in a LOCAL CACHE that survives restarts (a text file): u35 partial
- Rows 12 (LinkedIn, 2024-02), 213 (LinkedIn, 2025-09), 380, 434, 501 (Microsoft, 2026-04): HLD of a key-value store; single machine on an append / read-at-offset / create-file interface, then sharded: the sibling prep
- Rows 185, 226, 313 (BitGo, 2024 to 2026): an in-memory DATABASE with tables, typed columns, constraints: another problem

**Tiers and layers.**
- Row 423, Amazon SDE2 AWS, 2022-01: a library that takes a level and a sub-level and inserts a CACHING LAYER at that position: **none**
- Row 282, Uber SWE-2, 2025-03, bar raiser: multi-layered eviction strategies (design talk): u35, u42
- Rows 290, 338, 356, 492, and class C rows 261, 317, 361, 374: design a (distributed) cache: for images and videos; for VM images; "LRU and LFU in a distributed manner": u36, u37, u42

**Same loop, both asked (the LLD cache plus a dependency or ordering problem).** No row but D1 puts the graph INSIDE the cache.
- Amazon: rows 19 and 131 (2026-02: LRU, then Course Schedule II), 207 (2025-10), 392 (2022-08), 475 (2022: topological ranking, then LRU-like), 191 (PackageManager install order by DFS, then a cache), 452 (2025-01: install order or throw on a cycle, then recently-viewed), 386 (2022-09: resolve dependencies by topological sort, then an expiring set), 485 (a job scheduler with dependencies)
- Uber: row 38 (memoize with invalidation, then async tasks with dependencies, "topological sort expected")

## 4. Saturation check on the families

"Before" is what the root files recorded (`GAPS-AND-LEARNINGS.md` J2, J5; `VARIANT-DECK.md`). "Delta"
is what the 505 rows add. Counts are companies with a real prompt, read by hand; rough, as J2's were.

| family | before | delta adds | now | new company? |
|---|---|---|---|---|
| dependencies inside the cache / topological sort | Microsoft 2026-07, Kotak 2026-04 | nothing new inside the cache (row 142 is the known Microsoft row) | 2 | no |
| a cache and a dependency-order problem in one loop | Paytm 2026-03, Groww 2025-04, Amazon 2016 | Amazon x9 rows (2022 to 2026), Uber 2025-06 | 4 companies, 13 rows | Uber |
| transactions (BEGIN / COMMIT / ROLLBACK) | Zoho, Rippling, Amazon, Uber, Opendoor, Gojek, Coinbase, Wells Fargo | Microsoft 2024-06 (nested, an OA), Rippling 2024-02 and 2026-06, Uber 2022-11 | 9 | **Microsoft** |
| nested transactions | Heizen 2026 (stretch) | Microsoft 2024-06 (required) | 2 | **Microsoft** |
| undo / redo | Coinbase 2024 | Coinbase 2024-09 (same question, fuller text) | 1 | no |
| prefix scan | Coinbase 2024, Atlassian 2026 | Coinbase 2024-10 adds "contains search" | 2 | no; one new clause |
| value index | Zoho 2024, Heizen 2026, CRED 2022 | none | 3 | no |
| versioned / as-of reads | MongoDB 2026, Oracle 2026, Cars24 2024 | Confluent (4 rows), Uber 2023-10, Coinbase 2024-10 and 2025-01, Amazon (nearest, out of order) | 7 | **Confluent, Uber, Coinbase, Amazon** |
| durability of the store itself | Heizen 2026, Gojek 2024, Rubrik 2019, Paytm 2021 | Uber 2026-02 (a WAL in a single-node cache), Coinbase 2026-02, LinkedIn 2024-02, BitGo 2024-02 | 8 | **Uber, Coinbase, LinkedIn, BitGo** |
| tiers / levels | Paytm 2021-06, Gojek, PhonePe, Cohesity (`values.tsv` V6.03) | PhonePe (3 rows, 2 questions), Flipkart, Cleartrip 2025-01, Amazon 2025-06 and 2022-01, Uber 2025-03 (talk) | 8 | **Flipkart / Cleartrip, Amazon, Uber** |
| plans (limits as data) | Groww 2021 (rate limiter) | none for a cache | 1 | no |
| per-tenant / per-user limits | none (card C25 was PREDICTED) | Cleartrip 2025-01 (a per-user L1 of 5) | 1 | **first row** |
| namespaces / tags | none (card C23 was PREDICTED) | Amazon 2022-06 (two services, one key, kept apart) | 1 | **first row** (namespace half; tags still predicted) |

Saturated: dependencies inside the cache, undo, value index, plans. NOT saturated: tiers (the single
largest finding: five multi-clause machine-coding briefs), versioned reads, durability, transactions.

## 5. The new variants

Each is a card in `D:/LLD-trial/VARIANT-DECK.md` (ids C26 to C37, G09). Coverage is `cache3`'s.

| card | variant | evidence | cache3 |
|---|---|---|---|
| C26 | a multi-level cache L1..Ln: read down and promote; a full level DEMOTES its victim to the next; a new level when the last is full; delete everywhere; per-level stats with a window | PhonePe 2024-11 and 2025-11, Flipkart (undated), Cleartrip 2025-01, Amazon 2025-06 | u35 partial: two fixed tiers, promotion; no demotion, no growth, no timing window |
| C27 | "misses exceed hits: is it the size or the policy?" | Microsoft 2026-03 | told in pieces (u09, u12) |
| C28 | an aggregate over the live entries (`getAverage`, a sum), correct across expiry and eviction | Confluent 2022-01, 2025-03 and four undated rows | none |
| C29 | switch the eviction policy at run time; add a new policy live | Flipkart 2024-06, Flipkart 2024-07 | build-time only (u05 to u07) |
| C30 | a second seam: where the values live (heap, disk, remote) | Amazon 2023-10, PhonePe 2024-11 (extension) | none as a seam |
| C31 | `getRandom()` in O(1) beside get / put / delete | Uber 2022-08, 2022-11, 2026-06; Visa 2025 | none as an operation |
| C32 | a cache manager: named caches made from configuration, behind one facade | Amazon 2024-11, PhonePe 2024-11 (extension), Ixigo 2024-11 | u07 partial (a builder by name) |
| C33 | a set or counter whose entries expire, no capacity: count the live ones, discard the stale | Amazon (4 rows, 2022 to 2025), Uber 2024-04, 2025-05, 2025-11, MongoDB 2025-10, Meesho | mechanism in u19 to u21; the shape none |
| C34 | disguised: record a visit; return the first user who visited exactly once | Amazon 2024-06, 2024-09, 2022 | none (u45 builds two other disguises) |
| C35 | retrieve the n-th item received, or the N most recent, each with a size | Amazon 2022 (2 rows) | none |
| C36 | the key is a query with filters: what is the cache key? | Amazon (posted 2025-03), Cleartrip 2025-01, Uber 2025-06 (memoize) | u04 partial |
| C37 | a key and a sub-key: all values of a key, the latest for a pair, delete a sub-key | Coinbase 2025-01 | none |
| G09 | "write the unit tests for it" / test-first | Microsoft 2025-10, Confluent 2025-07, Cleartrip 2025-01, Meta 2025-11 | u02 partial |

Cards that gained evidence (no new card): C03 TTL per key (Microsoft 2026-03, Amazon 2026-03 and
2026-07, Uber 2024-06, Juspay 2026-06), C02 pluggable policy (Amazon 2025-07, 2025-09, 2025-11),
C08 transactions (Microsoft 2024-06, Rippling 2026-06), C09 nested (Microsoft 2024-06), C11 prefix
scan (Coinbase 2024-10, contains search), C13 versioned reads (Confluent, Uber, Coinbase, Amazon),
C14 threads (Confluent: `size()` and starvation; Microsoft 2025-01: no inbuilt library), C15
durability (Uber 2026-02, Coinbase 2026-02, LinkedIn 2024-02, BitGo 2024-02), C16 loader (Amazon
2022-01, PhonePe 2024-11), C17 write policy (PhonePe 2024-11, HDFC 2026-07), C20 distributed
(Microsoft 2025-10, Amazon 2024-12), C22 disguised (Amazon 2025-08, 2025-11), C23 namespace (Amazon
2022-06: PREDICTED becomes BANK), C25 per-tenant (Cleartrip 2025-01: PREDICTED becomes BANK).

A format, not a variant: the **staged round** (Meta 2025-11: 4 to 5 stages, each adding conditions
and unit tests; Coinbase: four parts, earlier tests re-run against later code; LinkedIn 2025-12: the
interviewer keeps adding features; Flipkart 2024-06: "add a new policy live"). It is the tower, asked
as a round.

## 6. What this changes for the plan

1. **Tiers move from a side unit to a spine stage with demotion.** Five briefs want N levels, a
   victim that moves down, and stats per level. `cache3` u35 has two fixed tiers and promotion only.
2. **TTL on the LRU, then threads on that same object, is now the most repeated chain** (Microsoft
   2026-03, Amazon 2026-03, Uber 2024-06, Confluent). `cache3` answers each on a different class.
3. **One configurable product** (PhonePe 2024-11: capacity, TTL, write policy, loader, all by
   configuration) is a brief, not only a gap we noticed.
4. **The staged round is real and recent.** The ladder round and the per-stage "absorb it" rep
   train exactly it.
5. **Nothing new on dependencies.** Microsoft and Kotak remain the two prompts; the stage is built
   on them as planned.
6. **Admission (TinyLFU) still has no interview row**, here or in the snapshot. It stays in the
   spine only as far as the wrapper-order card needs it.
