# Variant deck: drill cards for "now add X"

> Entry point for any new problem: `D:/LLD-trial/START-HERE-NEW-PROBLEM.md` (reading order, planning fixes, rulings).

Started 2026-09-28. A LIVING file, kept outside any one prep so every problem uses it. Each card is
one variant an interviewer adds to a working core. You drill it: take your running core, add the
card against a timer, then check the list. The deck grows with time (see "Keeping it up to date").

Related: `CROSS-CUTTING-REQUIREMENTS.md` (the checklist and the brief bank),
`GAPS-AND-LEARNINGS.md` J3 (round formats) and J5 (why a variant was missed).

---

## How to drill

1. **Start from a core you can write cold** (for the cache family: an LRU with a map + doubly linked
   list, `get`/`put` in O(1), a small demo). Time to a running core: target 30-40 minutes.
2. **Draw a card** (random, not in order). Read only the PROMPT line, as the interviewer would say it.
3. **Say the hidden questions aloud first** and pick answers. Asking them is part of the score.
4. **Name the move** ("a relation between entries, so a graph"), then build. Timer on.
5. **Stop at the time target.** Check the DONE list. Count the files and lines you touched: a
   variant that forced a rewrite of the core means a missing seam, so fix the core, not the card.
6. **Log it** in the table at the bottom. A card is LEARNED after two passes on different days.

Do 2-3 cards a sitting. Re-draw failed cards within a week.

**The DONE list (every card):**
- [ ] the hidden questions were asked and each answer is written as a decision in the code or a comment
- [ ] the core still passes its own demo, unchanged in behaviour
- [ ] the new behaviour lives behind one seam (a new class or interface), not spread through the core
- [ ] one run shows the variant working, and one shows its edge case (cycle, tie, expired key, empty tag...)
- [ ] complexity of every changed operation said aloud
- [ ] what you would do next (threads, persistence, scale) said in two sentences

## The moves (how new cards are made)

Interviewers build variants in a few repeatable ways. To predict new cards for any problem, run each
move over the problem's core entity and write a card for each sensible cell.

| move | what changes | building block |
|---|---|---|
| M1 an attribute on each entry | priority, weight, cost, TTL, version, owner | heap, TreeMap, a budget |
| M2 a relation between entries | depends-on, group, parent/child, sequence | graph + topological sort + cycle check; union-find; map of sets |
| M3 the rule uses the attribute or relation | evict lowest priority; fewest dependents; cheapest to recompute | a comparator + heap; an ordered walk |
| M4 a new operation | scan by prefix or range, bulk, count, transactions, undo, history | trie; TreeMap.subMap; layer stack; command + two stacks |
| M5 a non-functional constraint | threads, persistence, distribution, bounded bytes, latency | locks; WAL + snapshot; consistent hashing; weigher |
| M6 an interface | CLI, sessions, REST, listeners, config at runtime | a command parser; per-session context; observer |
| M7 borrowed from a sibling problem | a scheduler's dependencies, a limiter's plans, an editor's undo | whatever the sibling uses |
| M8 a classic DSA structure paired with the problem | heap, trie, graph, union-find, interval tree, Bloom filter | ask "what would this problem do with it?" |

**Evidence labels on each card:** BANK (a real row in the question bank, company and date given),
ROUND (the learner met it), PREDICTED (from the moves, no row found yet). PREDICTED cards are drilled
less often until evidence arrives.

---

## Cache and key-value family

Prep column: where the cache prep (`D:/LLD-trial/cache3`) builds it, "told" when only described,
"none" when not covered. Time is the target for adding the card to a running core.

| id | PROMPT (as said) | move | hidden questions to ask | block | time | evidence | prep |
|---|---|---|---|---|---|---|---|
| C01 | "Now make it LFU." | M3 | tie-break among equal counts? does an update count as a use? | freq buckets + minFreq | 15 | BANK: LinkedIn 2021, SAP 2019, Coupang 2024, Salesforce 2024, Paytm 2021 | stage-06-lfu |
| C02 | "Make the eviction policy pluggable (LRU, LFU, MRU, time-based)." | M3 | chosen at build time or run time? what does the policy see? | a policy interface | 10 | BANK: Flipkart 2024, Goldman 2021, Arcesium 2021/22 | stage-03-seam, stage-04-rules |
| C03 | "Each key has its own TTL." | M1 | absolute or sliding? lazy check, active purge, or both? does get of an expired key count as a miss? | lazy check + min-heap of deadlines | 15 | BANK: Uber 2024, Opendoor 2024, Coinbase 2024 | stage-16-ttl, stage-17-expiry |
| C04 | "Evict expired first, then lowest priority, then least recently used." | M1+M3 | priority ties? priority changes on update? | TreeMap of priority to LRU lists + expiry heap | 20 | BANK: British Petroleum 2023, Tesla (LeetCode) | u45 (PE-LRU) |
| C05 | "The cache holds at most 5 MB, not N entries." | M5 | how is a value's size measured? one value bigger than the budget? | weigher + evict until under budget | 15 | BANK: Tripjack 2026 | stage-19-weight |
| C06 | "Entries can depend on each other; maintain dependencies using topological sort." | M2 | cycles allowed? parent evicted with live children: block or cascade? parent updated: drop or recompute children? | graph + DFS cycle check on add + Kahn's order | 25 | BANK: Microsoft SDE-2 2026-07 | u34 partial (drop only); tower card |
| C07 | "When evicting, pick the item whose removal costs least to recompute." | M2+M3 | cost of an item: its own, or with its dependents? | graph + impact per item (DFS) + heap | 20 | BANK: Kotak 2026-04 | told |
| C08 | "Add BEGIN, COMMIT, ROLLBACK." | M4 | nested allowed? reads inside see own writes? other clients see what? | stack of write layers; commit merges down | 20 | BANK: Zoho 2024, Rippling 2024, Amazon 2024, Uber 2024, Opendoor 2024 | none |
| C09 | "Transactions can nest." | M4 | inner commit goes to the parent or the store? inner rollback? | the layer stack from C08 | 10 | BANK: Heizen 2026 (stretch) | none |
| C10 | "Add undo and redo." | M4 | undo of a TTL set? redo after a new write? | command objects + two stacks | 15 | BANK: Coinbase 2024 | none |
| C11 | "Scan keys with a prefix." / "wildcard queries" | M4 | ordered output? expired keys hidden? | trie, or TreeMap.subMap(prefix, prefix + max char) | 15 | BANK: Coinbase 2024, Atlassian 2026 | none |
| C12 | "Find all keys holding a value." / "COUNT of a value" | M4 | kept in sync inside a transaction? | value-to-keys index updated on every write | 15 | BANK: Zoho 2024 (COUNT), Heizen 2026 (stretch), CRED 2022 | none |
| C13 | "Get the value as of a timestamp / version." | M1+M4 | exact or latest at-or-before? old versions ever dropped? | per key TreeMap of version to value, floorEntry | 15 | BANK: MongoDB 2026, Oracle 2026 (LC 981), Cars24 2024 | none |
| C14 | "Make it thread-safe." | M5 | one lock first; read-write lock is WRONG for LRU (a get reorders) | synchronized / ReentrantLock; then striping | 15 | BANK: Microsoft 2025 (no library), most rounds | stage-22-locked, stage-23-striped |
| C15 | "Survive a restart." | M5 | every write logged or periodic snapshot? replay of expired TTLs? | append-only log + snapshot + replay | 25 | BANK: Heizen 2026, Gojek 2024, Rubrik 2019, Paytm 2021 | none (the cache's store, not its own durability) |
| C16 | "On a miss, load the value from the database." | M4 | two threads miss the same key at once? a failing load? | loader + single-flight | 15 | BANK: cache research feature "loader" | stage-24-loader, stage-25-negative |
| C17 | "Keep the database in sync: write-through, then write-behind." | M5 | read your own write while it is queued? | store seam; a queue that is itself a store | 20 | BANK: PhonePe 2026, Paytm 2025 | stage-26-store, stage-27-behind |
| C18 | "Tell me whenever something is evicted." | M6 | called under the lock? a listener that throws? | observer, called outside the lock | 10 | BANK: cache research feature "notify" | stage-21-notify |
| C19 | "Report the hit rate." | M6 | counted under threads? reset? | counters (LongAdder under threads) | 10 | BANK: cache research feature "stats" | stage-20-api |
| C20 | "It no longer fits on one machine." | M5 | spoken, not built: routing, a node joining | consistent hashing ring | 5 spoken | BANK: OYO, Amazon, Microsoft, MakeMyTrip, Google (O8) | stage-31-cluster, stage-32-replica |
| C21 | "Drive it from a command line." | M6 | errors for bad input? output format? | command parser + a dispatch map | 15 | BANK: Endurance 2019, Heizen 2026 | stage-36-loop |
| C22 | "Push(id, data) and pull(id), ids always increase." | M7 | a disguised LRU: which end is evicted? | map + ordered structure | 15 | BANK: Twilio 2022 | u45 (disguised openings) |
| C23 | "Invalidate every key with a tag / in a namespace." | M2 | a key in several tags? | map of tag to key sets, kept in sync | 15 | PREDICTED | none |
| C24 | "Some keys may never be evicted (pinned)." | M1+M3 | a full cache of pinned keys? pinned keys count to the budget? | pinned set skipped by the policy | 10 | PREDICTED (prep built it) | u45/u46 PinningPolicy |
| C25 | "Each tenant gets its own capacity." | M1+M5 | shared eviction or per tenant? | a cache per tenant, or per-tenant counters | 15 | PREDICTED | none |

## Cards for any problem (general)

| id | PROMPT | move | block | time | evidence |
|---|---|---|---|---|---|
| G01 | "Now make it thread-safe." | M5 | one lock on the whole object, then narrow it, with the reason | 15 | every family |
| G02 | "Undo the last action." | M4 | command pattern + history stack | 15 | BANK: text editors (Qualcomm 2024, DE Shaw 2021), Zeta 2025, Postman 2024, ServiceNow 2024 |
| G03 | "Different plans get different limits." | M1 | rules as data, looked up by plan (never an if-premium branch) | 10 | BANK: Groww 2021 (rate limiter tiers) |
| G04 | "Survive a restart." | M5 | log + snapshot + replay | 25 | see C15 |
| G05 | "Notify interested parties when X happens." | M6 | observer, synchronous vs queued | 10 | common |
| G06 | "Hold a resource for N minutes, then release it." | M1 | a hold with a deadline, released by a sweeper or lazily | 15 | BANK: Morgan Stanley 2020 (seat booking) |
| G07 | "Retrying the same request must not do it twice." | M5 | idempotency key + stored result | 15 | talked in payment and order rounds |
| G08 | "Change the configuration while it runs." | M6 | swap an immutable config object atomically | 10 | common |

---

## Keeping it up to date

Add or change cards from four sources, and note each change in the log below:
1. **A round the learner meets:** every requirement line in a real brief becomes a card if it is not
   already one (label ROUND). Also add the brief to the brief bank in `CROSS-CUTTING-REQUIREMENTS.md`.
2. **The live question bank:** re-scan `D:/LLD/career-switch-archive/24a-question-bank-dataset.tsv` for
   rows new since the last scan (match by text, ids are not stable) before any interview and at the end
   of every prep. A new variant becomes a card; a PREDICTED card that gains a row becomes BANK.
3. **A prep's research and planning:** every variant its research finds, and every cell of its moves
   grid, is checked against this deck. A new family gets its own section, like the cache's above.
4. **The drills:** a card that keeps forcing a core rewrite is a missing seam; record it in the
   problem's prep, not just here.

Rules: keep a card's id forever (never renumber); retire a card by marking it RETIRED with the reason;
the prep column is updated when a prep builds the variant.

## Change log

| date | change | source |
|---|---|---|
| 2026-09-28 | deck created: moves M1-M8, cache/KV cards C01-C25, general cards G01-G08 | question bank searches of 2026-09-25 to 2026-09-28; cache research O-rows |

## Drill log (the learner fills this)

| date | card | minutes | files / lines touched | done list passed? | notes |
|---|---|---|---|---|---|
