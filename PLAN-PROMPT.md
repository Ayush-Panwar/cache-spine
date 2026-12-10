# Planning session: the cache SPINE prep (option C + the new data)

Decided with the learner 2026-10-02. A NEW, short cache prep in `D:/LLD-trial/cache-spine`, built the
new way (`D:/LLD-trial/START-HERE-NEW-PROBLEM.md`), reusing the finished cache prep
`D:/LLD-trial/cache3` as its deep-dive library, and fed with the question-bank rows added since that
prep's research froze. It replaces `cache3/prep/TOWER-PROMPT.md` (that prompt's content is folded in
below).

Open a fresh session IN `D:\LLD-trial\cache-spine` (Opus 5.5, medium effort, no ultrathink) and paste
everything below the line as the first message. It researches the delta and plans; it builds nothing
until the learner approves.

---

Use the lld-prep skill. This session RESEARCHES THE NEW DATA and PLANS a new cache prep in
`D:/LLD-trial/cache-spine`. It builds no unit.

**First read `D:/LLD-trial/START-HERE-NEW-PROBLEM.md` whole and follow it.** Its section 1 files
(`GAPS-AND-LEARNINGS.md` parts A, B, D, J; `CROSS-CUTTING-REQUIREMENTS.md`; `VARIANT-DECK.md`) are
inputs to this plan. Grep their headings and read the parts named; do not read anything else whole.

**Why this prep exists.** `cache3` taught every concept in depth, one at a time (50 units): a core
`BasicCache` plus a separate wrapper per concept (`LockedCache`, `LoadingCache`, `StoreBackedCache`,
`TieredCache`, ...), never stacked; `CacheBuilder` builds only a plain `BasicCache`; the sweeper runs
over its own map; combinations were pairwise. What the learner lacks is the INTERVIEW SHAPE: a core
written from blank in about 40 minutes, every concern stacked onto that one product (the tower), and
new variants absorbed under time. This prep is that, and only that; it links to cache3 for depth.

**Constraints.**
- Do all the work in this session; never launch an agent; everything stays local; no git commit.
- You MAY read `D:/LLD-trial/cache3` (its research, plan files, stage code and unit pages) and
  `D:/LLD/ratelimiter/reference/` (for the tower's STRUCTURE only: stage folders `01-main-round` to
  `12-spring`, each `Main.java` staying about 286 lines, one small entry file per later concern, and
  `06-contention/06-contention-diff-recorded.txt`). Do NOT cat or Read whole: cache3's `BRIEF.md`,
  `STATUS.md`, `CORRECTIONS.md`, `prep/REPORT.md`, research files, the bank TSVs or gate scripts;
  grep or sed the slice you need.
- Learner rulings: no splitting a unit for length and no renumbering (2026-09-25); `verify --quick`
  only (2026-09-24); teach as a beginner's derivation, but here the learner already met each concept
  in cache3, so derive the STACKING, not the concept; desktop-only look; no change to the `lld-prep`
  skill (2026-09-26).
- The cache3 byte-budget defect (`BasicCache.put` of a held key under a byte budget stores the heavier
  value, then `reject` throws with the cache over budget; `cache3/END-WORK.md` section 5) stays a
  NAMED EXHIBIT (ruling 2026-09-27): where weight meets refusal, the spine names it and shows the run.
  Say in the plan whether the spine's own fresh code repeats it or avoids it, and why.

## Part 1: research the new data (the delta)

1. **The live bank against the frozen copy.** cache3 counted
   `D:/LLD-trial/cache3/research/bank/corpus-snapshot-2026-09-16.tsv`. The live bank
   `D:/LLD/career-switch-archive/24a-question-bank-dataset.tsv` has grown (the Microsoft "LRU cache
   that maintains dependencies using topological sort" row arrived that way). Row ids are NOT stable,
   so match by question TEXT. Write a script file (not inline shell; follow the gotchas in
   `D:/LLD/_scratch/round15/attended/ANALYSIS-PLAYBOOK-FULL-CONTEXT.md` section 1: awk `\b` is broken;
   run a positive control) that lists live rows whose text is absent from the snapshot and that
   mention a cache, LRU/LFU/MRU, eviction, TTL, key-value store, Redis or memcache in a design or
   coding sense.
2. **Read every delta row** (only those rows), and for each: company, date, round type, every
   requirement clause as its own line (a one-line gloss is never the spec), and whether cache3
   covers it (unit and stage, told, or none).
3. **Saturation check on the families found so far:** dependencies / topological sort, transactions,
   undo, prefix scan, value index, versioned reads, durability, tiers / plans, per-tenant limits. For
   any family with a new row, update the count.
4. **Write `research/DELTA.md`:** the script used, the counts (with the positive control), every
   delta row with its clauses and coverage, and the new variants. Add each new variant as a card in
   `D:/LLD-trial/VARIANT-DECK.md` (cache family; next free id; evidence BANK with company and date) and
   each full brief to the brief bank in `CROSS-CUTTING-REQUIREMENTS.md`; log both in the deck's change
   log.

## Part 2: plan the spine

Write `plan/PLAN.md` deciding, with reasons:

1. **The spine.** Unit 1 is the interview core from blank (an LRU, O(1) `get`/`put`, a seam for the
   eviction rule, the entry as a class so attributes have a place), timed at about 40 minutes. Each
   later stage is the WHOLE previous product plus one concern, every earlier concern kept on, every
   later concern written to hold the earlier ones (once thread-safe, always thread-safe). Suggested
   concerns, to regroup and order by evidence: expiry with a sweeper over the real cache; the byte
   budget; admission; the API, listeners and statistics; thread safety by default; loading, negative
   caching and single-flight; the store and invalidation; DEPENDENCIES (below); tiers; the cluster
   (spoken or small); the command loop. The cache3 concepts with no interview evidence stay in cache3
   as branches, linked, not rebuilt.
2. **Branches.** Alternative values of one seam (LRU, LFU, CLOCK, SIEVE, S3-FIFO, TinyLFU, ...): one
   stage shows the seam accepting them; each links to its cache3 unit.
3. **A REQUIRED dependency stage** (Microsoft SDE-2 2026-07; Kotak 2026-04): reject a dependency that
   would make a cycle, at add; a topological order of the affected keys (Kahn's); recompute parents
   before children; LRU eviction that skips or cascades a key with live dependents; Kotak's victim
   rule (least recomputation impact).
4. **Per stage:** the files that change (recorded as a diff: the honest cost of change); the
   interactions with EARLIER concerns forced on purpose (admission x weight, pinning x byte budget,
   expiry x frequency rules, striping x global state, a listener under a lock, loader x expiry x
   threads, which rules need a lock on a read, dependencies x eviction); the invariants added to ONE
   sheet (index = policy; budget = sum of weights; every exit told once; the heap covers every live
   deadline; counters add up; no cycle in the dependency graph) checked after every operation by a
   random-operation oracle over the whole stack; one timed "absorb it" rep.
5. **The assembly:** a builder that assembles the full stack in a stated order, thread-safe by
   default; the wrapper-order card (for example Pinning(TinyLFU(LRU)) against TinyLFU(Pinning(LRU)));
   the full `put` and `get` sequence drawn once, with why the order is what it is. A small `Main.java`
   with one entry file per concern; no check that forces each stage to reprint every earlier demo.
6. **The variant cards.** Every cache card in `VARIANT-DECK.md` (including Part 1's new ones) is
   placed: built in a spine stage, a timed card rep on the stacked cache, or left to the key-value-store
   sibling prep (`D:/LLD-trial/NEXT-PROBLEMS.md`) with the reason. Say which of C08-C13 and C15
   (transactions, nested, undo, prefix scan, value index, versioned reads, durability) the cache takes.
7. **The checklist.** Every item in `CROSS-CUTTING-REQUIREMENTS.md` answered APPLIES / TOLD / OUT; every
   brief in its brief bank replayed line by line ("unit N" or "out, because").
8. **Rounds.** Timed rounds on the stacked cache: the core in about 40 minutes, a ladder round with
   parts added (Uber / Opendoor / Coinbase / Rippling shape), and the Microsoft dependency prompt as a
   cold round.
9. **Machinery.** The build, page gates, `start.sh`, `verify.sh` and `chain.js` live in
   `cache3/prep`. Decide what to copy into `cache-spine` and what to change. Known: `chain.js` resolves
   ROOT from its own folder, but `TRANSCRIPTS` hard-codes `D--LLD-trial-cache3` (it must become
   `D--LLD-trial-cache-spine`), and its unit naming must reach the unit count; the `sitting` gate has
   no limit (keep it so); `demoReproduces` must check the core demo only.
10. **Cost and size.** Units, minutes each, priced cost at about $12-15 a unit on Opus 5.5 medium, and
    the Claude Max weekly share at about $23.55 per 1% of a week (calibrated 2026-09-23).

Then STOP and ask the learner to approve, change or cut the plan. Only after approval: set up the
machinery, write `plan/units.tsv`, `STATUS.md` "## Next" and `NEXT-SESSION.md` with a prompt block for
unit 1 (containing `bash prep/start.sh u01`), so the copied `chain.js` can run the units unattended.
After the build, update `VARIANT-DECK.md`'s prep column for every card the spine covers.
