# REPORT — one section per unit, appended by the unit's own session

Each section is headed "## Unit <number in words>" and ends with a list "Wrong or unsure".
Nothing in this prep can fail a unit (ruling 2026-10-02); that list is where a defect is raised.

## Superseded 2026-10-03: the first build of unit one (kept in prep/_superseded/u01-first-build)

Built 2026-10-02 (clock read 16:41Z), under SKILL.md bb692268…, FLOOR.md 38c999e0…, BRIEF.md 663a94b2….

**What was built.** `stage-01-core`: 6 new product files, 0 changed, 0 removed (recorded diff; the
plan estimated 6 new). `models/Entry.java` (15 lines), `models/Audit.java` (10),
`strategies/EvictionPolicy.java` (29), `strategies/LruPolicy.java` (61), `services/Cache.java` (95),
`Main.java` (91). Lab: `lab/oracle/Invariants.java` (I1, I2) and `lab/oracle/RandomOps.java`
(10 named edges, 8 fixed seeds x 2,000 operations, a slow LRU model, one VERDICT line);
`lab/u01/drivers/Trace.java` (the stepper's two recordings); `lab/u01/wrong/services/Cache.java`
(the one wrong version: makes room before it looks); `lab/u01/drill/grade.sh` (the rebuild grader:
compiles a folder with the oracle), `selftest.sh`, `attempt/`; `lab/u01/run-all.sh`.
Page: `prep/build/lessons/u01.js` -> `prep/u01.html`, three sections, two drawings, one stepper
with two tracks and three questions, six files shown whole with notes, broken beside fixed, one
completion step, the 40-minute cold rebuild.

**What the seam is, for later units.** The rule is told `onInsert`, `onRead`, `onWrite`,
`onRemove` with the `Entry` itself, and asked `coldFirst()` (an iterator; asking changes nothing).
`Cache.put` refuses, looks up, decides (collects victims), then mutates; every exit goes through
the private `leave()`. `get` returns null for a miss; null keys and values are refused. Stage 1 has
no `remove`, no builder, no lock: those are stages 5, 2 and 4.

**Minutes.** The page states 25 min read + 40 min rep = 65 (planned 22 + 40 = 62). `units.tsv`
corrected to 25 / 40 / 65.

**SUMMARY lines.** `stage.sh`: "SUMMARY: 0 warning(s)"; oracle "VERDICT: PASS 10 named edges and
16000 random operations; the sheet held after each". `unit.sh`: "no page warnings".
`look.sh`: "LOOKED AT 30 combinations; 0 broken, 10 worth a look".
Browser pass (Claude in Chrome, 1536 wide): every stepper step pressed on both tracks, the three
questions appeared at steps 5, 6 and 7 and matched their operations; every reveal opened; the
completion grader answered on empty input; one link into the earlier prep opened its page at the
right section; no sideways scroll; tab closed and the viewer I started stopped.

**Corrections answered.** T1: nothing wraps the cache. T2: `put` decides before it mutates; the
wrong version shows the opposite. T3: no lock yet, no user code called. T4: `Main.java` holds the
contract, the ledger and the core demo only. T5: every file written with Write/Edit or node, no
heredoc for sources. T6: ten links, all through `c3()`. T7: see the list below. 1, 5, 6, 7, 8, 9,
23, 32, 36: the page checks for these printed nothing; 17, 33: every number on the page is `n()`
from a run or a given; 11, 12: the page carries the moves and points to the earlier prep for the
round; 28, 38: not checked by anything but my own reading.

### Wrong or unsure

- The grader self-test (`lab/u01/drill/selftest.sh`) runs the grader on the reference AND on the
  page's one wrong version, and records "-> FAIL, as expected". The ruling says no planted-defect
  trials for checks. I kept it because plan section 6 already requires that wrong version to be run
  through the oracle and shown failing, the grader IS the oracle on a folder, and the page's cold-rep
  text (from `dsl.js`) says the grader is shown failing. If this crosses the ruling, delete the
  second half of `selftest.sh`; the `drills` page check will then warn in every unit.
- `stage.sh`, `unit.sh` and the lab runner were run more than once: I ran `lab/u01/run-all.sh` and
  `node record-diff.js` directly while writing (the page cannot build without `DIFF.json`), and
  `run-all.sh` plus `unit.sh` once more after `stage.sh` and `look.sh`, to fix a stepper legend.
  `stage.sh` and `look.sh` themselves ran once, BEFORE that last legend change; the change touched
  only a string in `Trace.java` and the two `.json` recordings.
- The stepper legend first said a dropped key is "struck through". It is not: `client.js` puts the
  index in `.st-index` and `style.css` styles `.st-map span.kv.dropped`, so the strike-through rule
  never applies. I changed my legend, not the shared stylesheet. The dropped key is shown plain,
  after the held ones. Worth fixing in the machinery.
- The server for the browser pass was started in the background (the task asked for it) and
  stopped through its task id.
- Look: 10 "worth a look" contrast pairs under 4.5:1 (for example the orange tag at 3.60:1, comments
  at 4.37:1). All are the approved stylesheet's colours, not this unit's; left as they are.
- The refusal branch in `put` ("no victim") cannot fire in this stage: LRU always has a candidate.
  It is code no run reaches until a later rule can say nobody. The page says so. It is there because
  the unit brief asked for decide-before-mutate with candidates; a reader may still call it written
  ahead of its requirement.
- The oracle's model is LRU only and it compares the cold-first ORDER. Unit two must grow the model
  when the rule can be chosen; a rebuild with a different tie order would fail it.
- The grader accepts any RuntimeException as "refused" for null and capacity edges.
- `Entry.prev` / `next` are public mutable fields. Chosen for one lookup per hit and a 40-minute
  build; the page names the cost. LFU in unit two may need more per-entry state than two links.
- The memory answer (S6) is a count of fields, labelled as not measured in bytes.
- The "what comes next" table states where later concerns will plug in. Those are intentions, not
  measurements; the page says each later page prints its own diff.
- The spoken line in section one is labelled kit practice; the one in section two is labelled
  measured against `grader-selftest.txt`.
- The first seeds I tried all drew capacity 6 from `Random` (adjacent seeds, first draw); capacity
  is now `1 + seed % 8`, so the eight seeds cover capacities 1 to 8.
- Scorecard movement for Stop 2 was not computed: I did not read FLOOR.md or plan section 11, so
  which floor lines unit one moved, with numbers, is still owed to the learner.
- No FLOOR lines written (the brief asks for that after the last unit).

## Unit one

Rebuilt 2026-10-02 (clock read 17:14Z at `stage.sh`), under SKILL.md bb692268…, FLOOR.md 38c999e0…,
BRIEF.md 5623d220…. The superseded build was not read and nothing was copied from it.

**What was built.** `stage-01-core`: 3 new product files, 0 changed, 0 removed (recorded diff):
`models/Entry.java` (14 lines), `services/Cache.java` (95), `Main.java` (85). ONE class holds the map
and the list. No eviction interface, no `strategies/`, no hooks, no `remove`, no builder, no lock.
The list code is private methods of `Cache`: `touch`, `unlink`, `linkHot`, `coldest`.

The page grows the cache; each step is a small version under `lab/u01/steps/`, run by
`lab/u01/run-all.sh`, every number from a run:

| step | what it is | the run shows |
|---|---|---|
| s1 | a `HashMap` with get and put | 100000 keys put, 100000 held |
| s2 | a capacity; evicts whichever key the map hands over | size held at 3; the key that left was A, read a moment before |
| s3 | the order in an `ArrayList` of keys | the right key (B) leaves; 500 / 5009 / 50120 keys looked at per read at 1,000 / 10,000 / 100,000 entries |
| s4 | map points at a node of a doubly linked list; `unlink`, `linkHot`, `touch` named here | 6 links written per read at all three sizes |
| s4 `NoGuards` | s4's two list methods without their three `if` lines, on five list shapes | 4 of 5 shapes throw |
| s5 | two sentinels; `coldest()` named here | same counts, no branch in the list code |
| s5 `Edges` | capacity 0, null value, null key on s5 | 3 answers nobody chose |
| product | `models/Entry`, the three refusals | `lab/u01/drivers/Edges`: 4 of 4 calls refused |

Laid down for every later stage: the stage folder form; `lab/oracle/Invariants.java` (I1, I2) reading
`Cache.audit()`; `lab/oracle/RandomOps.java` (7 named edges, 8 fixed seeds, a slow list-of-keys model,
one `VERDICT:` line; 32041 operations); the rebuild grader `lab/u01/drill/grade.sh <folder>`. One
wrong version (`lab/u01/wrong/`: eviction forgets `map.remove`) is run through the oracle as a
teaching run, per PLAN section 6.

Page: 9 sections, 3 drawings, 1 stepper (9 frames, 4 questions), 12 answer-first boxes, 3 checks,
1 completion (6 blanks), 3 spoken lines, 1 defend block, the 40-minute rebuild. Links to the earlier
prep: 8, all through `c3()`.

**Minutes.** The page states 25 min read + 40 min rep = 65 (was 22 + 40 = 62). `units.tsv` corrected.

**What the three commands printed.**
- `stage.sh stage-01-core`: `SUMMARY: 0 warning(s)`; oracle `VERDICT: PASS 7 edges, 8 seeds, 32041
  operations; the sheet and the model held after each one`.
- `unit.sh u01`: 2 of 31 checks warned (both below).
- `look.sh`: `LOOKED AT 30 combinations; 0 broken, 8 worth a look`.
- Browser pass: stepper stepped to 9 of 9 through the DOM, each question appeared before its own
  step; the link to the earlier prep's sentinels section opened; no page overflow at 1396 px, no
  code block scrolling sideways; three screenshots read (light theme only).

**Corrections answered.** T1: nothing wraps the cache. T2/T3: not reachable yet (nothing refuses
after a change; no lock, no user code); both refusals in `put` come before any change. T4: `Main`
is 85 lines. T5: files written with Write/Edit; in-place edits by `node`/`sed`. T6: no plain mention
(check quiet). T8: each name asked "which step needed it?": the list s3, node/unlink/linkHot/touch
s4, sentinels/coldest s5, Entry and refusals s6, audit at the files (for the checks). T7: below.
Carried 1, 5, 6, 7, 8, 9, 23, 32, 36: checks quiet, stepper stepped by hand. 17, 33: every number
is `n()` from a run or printed by the program that counted it.

### Wrong or unsure

- WARN left, `drills`: "the grader's self-test is not in stage-01-core". The check wants a recorded
  planted-defect run of the grader; the ruling forbids writing one. The check should be retired or
  changed.
- WARN left, `verdicts`: `lab/u01/runs/oracle-on-wrong.txt` is quoted and its verdict is FAIL. It is
  the teaching run PLAN section 6 asks for (the eviction that forgets the map). The task prompt also
  says to write no self-test that plants a defect in a checker; I read the section 6 run as teaching,
  not as a trial. If the learner reads it the other way, delete `lab/u01/wrong/`, its two lines in
  `run-all.sh` and the last three parts of the page's testing section.
- I edited shared machinery: `build/dsl.js` `cold()` now leaves out the self-test sentence when a
  unit has none. The cold block still says "compiles your file" and shows the grader command
  without its folder argument; the printable prompt under it has the full command.
- `stage.sh` was run once. `lab/u01/run-all.sh` and `unit.sh` were run several times while writing
  (run-all four times before `stage.sh`). `look.sh` once. After `stage.sh` only `units.tsv` changed.
- The server for the browser pass was started in the background (the prompt asks for it) and stopped
  by its task id. The earlier-prep link was opened by navigating to its href, not by a mouse click.
  Dark theme was not looked at by eye in the browser pass; `look.sh` covers both themes.
- Look: 8 "worth a look" contrast pairs under 4.5:1 (tag 3.60:1, note-lines 3.79:1, comments
  4.37:1 and 3.72:1 on the red diff side, primary buttons 4.14:1, badge 4.50:1, given 3.60:1). All
  are the approved stylesheet's colours; left.
- `audit()` returns `Map<String, Object>` (capacity, mapKeys, listKeys, listValues), untyped. Chosen
  so the product stays one class plus `Entry` and every stage can add a key without a new type. A
  typed record in `models/` would be cleaner; unit two may want to decide. The learner must type
  `audit()` in the 40-minute rep because the grader reads it.
- "A miss that is not a value" is done as: null values refused, so `null` from `get` is only ever a
  miss. Not `Optional`. The page states it as a decision.
- Null is refused with `NullPointerException` (`Objects.requireNonNull`); the oracle accepts that or
  `IllegalArgumentException`.
- s2's "the key that left was A" depends on `HashMap`'s iteration order for the keys A, B, C on this
  JDK (26). On another JDK a different key could leave; the page's sentence would then be wrong
  while the run stays honest.
- s3 counts only the search; `ArrayList.remove(0)` also shifts and is not counted. The page says so.
- The counters in s3, s4, s5 are a public `steps` field marked "measuring only"; the product has none.
- R4 (O(1)) is not checked by `Main`; it prints that. The evidence is the s4/s5 counts.
- The oracle compares the hot-first ORDER with an LRU model; unit two must grow the model when the
  rule can be chosen.
- `Entry.prev`/`next` are public mutable fields.
- The memory answer is a count of fields, labelled as not measured.
- The entry section is kind `ground`, not `mechanism`, so the checks do not ask it for a spoken
  line; it has one answer-first box and the defend block.
- Reading grade and term checks are quiet, but whether the derivation reads well is for Stop 2.
- Scorecard movement for Stop 2 was not computed (FLOOR.md and PLAN section 11 not read); still owed.
- No FLOOR lines written (due after the last unit).

## Unit two

Built 2026-10-02 (clock read 17:44Z after the browser pass), under SKILL.md bb692268…, FLOOR.md
38c999e0…, BRIEF.md 5623d220…. One main session, no agent. Unit one's files were not touched.

**What was built.** `stage-02-rules`: 7 new product files, 3 changed, 0 removed (recorded diff; the
plan estimated 5 new, 2 changed):

| file | status | counts |
|---|---|---|
| `strategies/EvictionPolicy.java` | new | 26 lines: `onInsert`, `onRead`, `onWrite`, `evict`, `keys` |
| `strategies/LruPolicy.java` | new | 85: stage one's `touch` / `unlink` / `linkHot` / `coldest`, moved |
| `strategies/FifoPolicy.java` | new | 36 |
| `strategies/LfuPolicy.java` | new | 77: a count per key, a `LinkedHashSet` per count, LRU tie-break |
| `strategies/ClockPolicy.java` | new | 72: a ring of slots, a bit, a hand |
| `strategies/Policies.java` | new | 27: `byName`, `names` |
| `RulesMain.java` | new | 106: the entry file of this concern; checks R6 and R7 |
| `services/Cache.java` | changed | +28, ~14, -23 (100 lines): the list is gone; `Cache(int, policy)`, `setPolicy` |
| `models/Entry.java` | changed | ~1, -2 (12 lines): the two links left with the list |
| `Main.java` | changed | +15, ~2, -3: R6, R7, the out-of-scope line, 7 ledger lines; the demo is untouched |

The page grows the stage in seven steps (`lab/u02/steps/`, run by `lab/u02/run-all.sh`):

| step | what it is | the run shows |
|---|---|---|
| s1 | stage one's `Cache` with FIFO added by a flag | it works, and `Cache.java` changed in 6 places |
| s2 | the list moved behind `EvictionPolicy` (one `onUse` hook), LRU as its first class | stage one's `Main` and oracle, NOT edited, compiled against it: 0 of 20 and 0 of 16 lines differ; 109 lines in 2 files became 191 in 4 |
| s3 | `FifoPolicy` as one file beside s2's files | same answers as the flag; `Cache.java` not opened |
| s4 | a rule the one-hook seam cannot carry ("written longest ago leaves"): `onUse` split into `onRead` and `onWrite` | a read and a write reach the rule as the same call; after the split a 5-line lab rule (`LrmPolicy`) gives the wanted keys |
| s5 | LFU | LRU loses the key read most; LFU keeps it, breaks a tie by recency, lets a newcomer go first |
| s6 | CLOCK | same first victim as LRU, a different second one |
| s7 | the switch: a wrong version that only swaps the field, then `setPolicy` | I1 broken, then a `NullPointerException` on the next eviction |

The seam is KEY-based: a rule is handed keys, never entries, and owns all its own data. That is why
`LruPolicy` has its own map from key to node (a second lookup per use), and why `Entry` lost its
links. The page states this cost and the reason (a new rule must not edit `Entry`).

**The sheet and the oracle.** I1 is now "the map and the rule hold the same keys, each key once".
`RandomOps` takes the rules as arguments (default: all four), keeps one slow list-of-keys model
with a few lines per rule (and for `mru`, for the rep), and has the switch as an operation: 7
stage-one edges on a default cache, 3 per-rule edges, 16 switch pairs, a used rule refused, an
unknown name refused; 8 seeds per rule and 8 switching seeds.
`audit()` is KEPT untyped (`Map<String, Object>`), with one more key (`rule`); the key `listKeys`
kept its name so stage one's `Main` and oracle run unedited against every step.

**Reps.** Rebuild from the previous stage, 20 minutes: start from `lab/u02/before/` (a copy of stage
one's product), extract the seam, add FIFO, `Policies`, `setPolicy`; graded by
`lab/u02/drill/grade.sh <folder>` (the oracle for `lru fifo`). Absorb, 10 minutes: add `MruPolicy`
under the name `mru` without editing `Cache`; graded by `lab/u02/drill/absorb.sh <folder>` (the
oracle for five rules). A reference answer is in `lab/u02/drill/answer/`, not shown on the page.

Page: 12 sections, 3 drawings, 2 steppers (8 frames x 4 rules with 2 questions; 12 frames with 3
questions), 17 answer-first boxes, 6 checks, 1 completion (5 blanks), 6 spoken lines, 5 tables, 1
defend block, 21 links to the earlier prep (all `c3()`).

**Minutes.** The page states 37 min read + 30 min rep = 67 (planned 24 + 25 = 49). `units.tsv`
corrected.

**What the three commands printed.**
- `stage.sh stage-02-rules`: `SUMMARY: 0 warning(s)`; `Main` prints what it printed in stage one;
  oracle `VERDICT: PASS 13 edges, 40 seeds, 160293 operations; the sheet and the model held after
  each one`.
- `unit.sh u02`: `SUMMARY: 2 of 31 checks warned` (both below; 9 warned on the first build, 7 cleared).
- `look.sh`: `LOOKED AT 42 combinations; 0 broken, 12 worth a look`.
- Browser pass (1396 px, light theme): both steppers stepped to the end through the DOM on every
  rule; each question appeared before its own step; evictions per rule matched `RulesMain`; no page
  overflow, no code block scrolling sideways; the link to the earlier prep's CLOCK section opened;
  one screenshot read (the CLOCK drawing).

**Corrections answered.** T1: the rule is inside the product, nothing wraps the cache. T2: `setPolicy`
and the constructor refuse a used rule before anything changes. T3: no lock yet. T4: `Main` is 97
lines, demo untouched; `RulesMain` 106. T5: files by Write/Edit; in-place edits by small `node`
scripts written with Write. T6: check quiet. T8: each name asked "which step needed it?": the
interface, `onInsert`, `onUse`, `evict`, `keys`, the second constructor at s2; `onRead`/`onWrite`
at s4; `Policies` at the by-name section; `setPolicy` and the used-rule refusal at s7; no `remove`,
no candidates. T7: below. Carried 1, 5, 6, 7, 8, 9, 23, 32, 36: checks quiet, steppers stepped.
17, 33: every number is `n()` from a run or printed by the program that counted it.

### Wrong or unsure

- WARN left, `drills` (twice): "the grader's self-test is not in stage-02-rules". Same as unit one:
  the check wants a planted-defect run; the ruling forbids one.
- WARN left, `verdicts`: `lab/u02/runs/oracle-on-wrong.txt` is quoted and its verdict is FAIL. It is
  the teaching run of PLAN section 6 (a switch that only swaps the field). Same reading as unit one;
  if the learner reads it as a planted defect, delete `lab/u02/wrong/`, `steps/s7/`, their lines in
  `run-all.sh` and the first half of the page's switch section.
- `stage.sh` was run TWICE, not once: the first page build warned on code (comment lines too wide
  for a diff column, run lines over 96 columns), so product comments and lab output changed and the
  stage had to be recorded again. `run-all.sh` was run about five times, `unit.sh` three, `look.sh`
  once. After the second `stage.sh` only the lesson file and `units.tsv` changed.
- The server for the browser pass was started in the background (the pass needs it) and stopped by
  its task id. The link was opened by navigating to its href, not by a mouse click. The second
  screenshot timed out (hidden tab), so only the CLOCK drawing was seen by eye; the seam and LFU
  drawings and the dark theme were not. In the CLOCK drawing the "wraps to A" arrow points away to
  the right of C and reads a little loose.
- Minutes are 67 against 49 planned; the read alone is 37.
- PLAN DEVIATION, design: the plan says "a rule chosen by name in the builder". There is no builder
  yet; the name table is `strategies/Policies.byName`. A builder would have had nothing else to
  build. The stage that adds the builder should call `Policies.byName` from it.
- PLAN DEVIATION, count: 7 new and 3 changed against 5 and 2 estimated (`Policies` and `Entry` were
  not foreseen; `RulesMain` was not counted).
- The read / write split was FORCED with a rule the stage does not ship (`LrmPolicy`, in the lab):
  none of LRU, LFU, FIFO, CLOCK needs to tell a read from a write. Without that step the honest
  seam would have one `onUse` hook and `seams.tsv` ("insert, read, write and a victim") would be
  ahead of its need. The learner may prefer one hook.
- The key-based seam costs a second map lookup on every use (in LRU, LFU, CLOCK). It is stated on
  the page as read off the code, NOT measured. An entry-based seam would avoid it and make every
  rule edit `Entry`.
- `evict()` both chooses and forgets. Stage 6 (decide, then mutate; several candidates) will have
  to split it.
- `LfuPolicy.lowest` is stale between an eviction and the insert that follows; correct today only
  because `Cache.put` always inserts next. Stage 3's `remove` must repair it. The file says so.
- `FifoPolicy` is an `ArrayDeque`: it cannot remove from the middle in O(1). Stage 3 will have to
  change it. The page says so in a check.
- `ClockPolicy.evict` leaves a null slot until the next insert; `keys()` skips it. Same dependence
  on "an insert follows an eviction". A new key's bit starts clear; a write sets the bit.
- CLOCK's stepper track shows the keys in LEAVING order, not ring order, so a read looks like a
  move there. The drawing above it shows the ring; the legend says what the boxes mean.
- `setPolicy` with a rule shared by two caches is not guarded (only "holds no keys" is checked).
  The same rule object given back to its own cache is refused if it holds keys.
- `audit()` kept untyped and the key is still called `listKeys` though it is the rule's keys.
- `audit()`'s `rule` is the class's simple name; an anonymous or subclassed rule prints oddly.
- LFU's table row "a key popular last week stays" is told, not run here (linked).
- The "two lookups per hit" row and "six link writes" for LRU's use: the six is unit one's
  measurement (`stage-01-core/lab/u01/runs/s4.txt`), not re-measured on `LruPolicy`.
- The four-rule stepper asks one question per step for all four rules; its answer lists each rule.
- `MruPolicy` (the reference answer) uses `LinkedHashSet.removeLast()`, Java 21 or later. The harder
  variant of the rep (LFU with a smallest-key tie) has no grader.
- The rebuild grader needs `Policies` and `setPolicy` to compile, so the 20-minute rep is the seam
  + FIFO + the name table + the switch, more than "extract and add one rule".
- `lab/u02/before/` is a copy of stage one's product and two recordings, so the stage runs alone;
  it will go stale if stage one is ever corrected.
- The `diffBench` component labels its two sides "broken" and "fixed" in its marks line; it is used
  here for "what left / what arrived" and "one hook / two hooks", where neither side is broken.
- The decisions table links to the earlier prep's round page with `c3('u10', 'open')`, which is not
  in this unit's `links.tsv` row; the links check was quiet.
- Lab driver files (`Run.java`, `Trace.java`, `RandomOps.java`) have lines over 84 columns; they are
  pointed at, not shown.
- Reading grade and term checks are quiet, but whether the derivation reads well is for the learner.
- Scorecard movement not computed; no FLOOR lines written (due after the last unit).
- The session's dollar cost was not measured from inside it; `prep/chain.js` prices it.

## Unit three

Built 2026-10-02 (clock read 19:06Z after the browser pass), under SKILL.md bb692268…, FLOOR.md
38c999e0…, BRIEF.md 6c7d2557…. One main session, no agent. Units one and two were not touched.

**What was built.** `stage-03-expiry`: 5 new product files, 8 changed, 0 removed (recorded diff; the
plan estimated 4 new, 3 changed):

| file | status | counts |
|---|---|---|
| `ExpiryMain.java` | new | 142 lines: the entry file of this concern; checks R8, R9, R10 |
| `models/ExpiryHeap.java` | new | 49: pairs (deadline, key), earliest first, over `PriorityQueue` |
| `strategies/ExpiryPolicy.java` | new | 15: `afterWrite(now, ttl)`, `afterRead(now, ttl, deadline)` |
| `strategies/AfterWrite.java` | new | 17: a read leaves the deadline |
| `strategies/AfterAccess.java` | new | 17: a read counts the time to live again |
| `services/Cache.java` | changed | +100, ~7, -4 (196 lines): clock, default ttl, expiry policy, heap; `put(k, v, ttl)`, `sweep(maxWork)`, private `drop` and `arm` |
| `models/Entry.java` | changed | +4: `NEVER`, `ttl`, `deadline` |
| `strategies/EvictionPolicy.java` | changed | +3: `remove(key)` |
| `strategies/LruPolicy.java` | changed | +6: `remove` is the existing `unlink` |
| `strategies/FifoPolicy.java` | changed | +10, ~3, -1: `ArrayDeque` became `LinkedHashSet` |
| `strategies/LfuPolicy.java` | changed | +17, ~1, -4: `remove`; `evict` repairs a stale `lowest` and calls `remove` |
| `strategies/ClockPolicy.java` | changed | +43, ~7, -20: the array of slots became a ring of linked slots |
| `Main.java` | changed | +17, ~2, -2 (112 lines): R8 to R10, the out-of-scope line, 6 ledger lines; the demo is untouched |

`RulesMain.java` and `strategies/Policies.java` are unchanged.

The page grows the stage in seven steps (`lab/u03/steps/`, run by `lab/u03/run-all.sh`):

| step | what it is | the run shows |
|---|---|---|
| s1 | a deadline per entry, read off `System.currentTimeMillis()` | a hit; the expiry cannot be run without waiting |
| s2 | the clock handed in (`LongSupplier`) | first miss at tick 5; then a dead entry read: promoted under LRU, counted under LFU, and live B evicted in its place (F01) |
| s3 | the check first, and the entry leaves the MAP only | I1 broken at the read, I2 broken three puts later (3 of 2) |
| s4 | `remove` on the seam, `drop` in the cache; the quickest `remove` in each rule | LRU fine; FIFO compares every key (10, 1000, 100000); LFU `evict()` throws after a removal; CLOCK goes to 4 of 3 through the cache. Then the finished rules: 0 compared, no throw, 3 of 3 |
| s5 | the heap, purged on a write; a wrong sweep that believes every pair; `sweep(maxWork)` | live C evicted while two dead are held; after: C stays, 3 pairs taken of 1000 entries; the stale pair removes a re-put key (F02), then does not; `sweep(3)` returns 0, 2, 2, 0 |
| s6 | `ExpiryPolicy` with two classes | a session read every 4 ticks dies under a fixed ttl and lives under after-access; 1000 reads leave 1001 pairs |
| s7 | the four interactions, on the finished cache, under all four rules | never promoted or counted; the dead leave before the live; an LFU count restarts at one; a switch sweeps first |

**The sheet and the oracle.** I3 (every held deadline has a matching heap pair) and I4 (no expired
entry returned, asked around each `get`). `RandomOps` gained `tick` and `sweep` as operations, a put
with its own ttl, a model with deadlines and no heap, 7 new edges (two of them over all 16 rule
pairs or all four rules); odd seeds run after-access. `audit()` gained `now`, `deadlines`, `heap`.

**Reps.** Rebuild from `lab/u03/before/` (stage two's product), 30 minutes, graded by
`lab/u03/drill/grade.sh` (the whole oracle). Absorb, 10 minutes: `getAverage()` over the live
entries, graded by `lab/u03/drill/absorb.sh` (`AverageCheck.java`: 5 cases, 16 seeds). A reference
answer is in `lab/u03/drill/answer/`, not shown on the page.

Page: 11 sections, 3 drawings, 1 stepper (14 frames x 2 policies, 4 questions), 16 answer-first
boxes, 7 checks, 1 completion (4 blanks), 7 spoken lines, 4 tables, 3 decision tables, 1 defend
block, 5 links to the earlier prep (all `c3()`), a patterns table of 6 names.

**Minutes.** The page states 49 min read + 40 min rep = 89 (planned 28 + 30 = 58). `units.tsv`
corrected.

**What the three commands printed.**
- `stage.sh stage-03-expiry`: `SUMMARY: 0 warning(s)`; `Main` and `RulesMain` print what they
  printed in stage two; oracle `VERDICT: PASS 20 edges, 40 seeds, 160579 operations; the sheet and
  the model held after each one`.
- `unit.sh u03`: `SUMMARY: 2 of 31 checks warned` (both below; 9 warned on the first build).
- `look.sh`: `LOOKED AT 54 combinations; 0 broken, 14 worth a look` (two of the 14 are new, below).
- Browser pass (1242 px, light theme, through the DOM): 11 headings, none "undefined"; no page
  overflow; no code block scrolling sideways; both stepper tracks stepped to 14 of 14, the first
  question appearing before its own step; the first link to the earlier prep opened on its
  section.

**Corrections answered.** T1: expiry is inside `Cache`, nothing wraps it. T2: a negative ttl and a
used rule are refused before anything changes. T3: no lock yet; the clock is the only user code
called. T4: `Main` 112 lines, demo untouched; `ExpiryMain` 142. T5: files by Write/Edit; in-place
edits by `sed -i` and two throwaway `node` scripts written with Write and deleted. T6: links check
quiet. T8: each name asked "which step needed it?": `deadline` and `put(k, v, ttl)` at s1; the
clock at s2; `remove` and `drop` at s4; `ExpiryHeap`, `sweep`, `arm` at s5; `ExpiryPolicy`, `ttl`
on the entry at s6. T9: named after the code: dependency injection, Strategy (second axis), Liskov,
open/closed at its limit, lazy deletion, single responsibility, YAGNI. T7: below.

### Wrong or unsure

- WARN left, `drills` (twice): "the grader's self-test is not in stage-03-expiry". Same as units
  one and two: the check wants a planted-defect run; the ruling forbids one.
- WARN left, `verdicts`: `lab/u03/runs/oracle-on-wrong.txt` is quoted and its verdict is FAIL. It is
  the teaching run of PLAN section 6 (a sweep that believes every heap pair). If the learner reads
  it as a planted defect: delete `lab/u03/wrong/`, its lines in `run-all.sh`, and on the page the
  wrong-file listing, the two stale runs' first half and the oracle-on-wrong run.
- `look.sh`, two NEW contrast notes: `#8c6d1f on #e3f1e8 = 4.17:1` (an annotation such as
  `@Override` on an added line, 30 places) and `#b0561a on #e3f1e8 = 4.30:1` (a number on an added
  line, 6 places). Colours of the page system, not changed here.
- `stage.sh` was run TWICE, not once: after the first run the page checks asked for narrower
  code lines and a VERDICT line in every lab program, so code changed and the stage had to
  be recorded again. `run-all.sh` about four times, `unit.sh` four, `look.sh` once.
- The viewer I started for the browser pass (in the background, as the pass needs) exited at once:
  port 8732 was already answering, served by a process that is not mine. I used that one and did
  not look for it or stop it. So there was no server of mine to stop.
- Browser pass was by DOM only: no screenshot was taken, so no drawing and no dark theme was seen by
  eye. The three drawings are unchecked for overlap of labels. The link was opened by navigating to
  its href, not by a click. The second stepper track was stepped after the questions had been
  answered on the first, so its questions were not seen gating.
- PLAN DEVIATION, design: a `put` sweeps EVERY due pair (`sweep(Integer.MAX_VALUE)`), where PLAN
  section 7 step 4 says "bounded work". Bounded there, a live entry could be evicted while a dead
  one is held, which the plan row forbids. A burst of expiries makes one put slow; the page says so.
- PLAN DEVIATION, names: the seam table says `strategies/ExpiryPolicy + models/ExpiryHeap`; the two
  classes are `AfterWrite` and `AfterAccess` (short, so the ledger column holds them). The clock is
  `java.util.function.LongSupplier`, not a type of this code. No builder: the full constructor has
  five arguments.
- PLAN DEVIATION, count: 5 new and 8 changed against 4 and 3 estimated. The remove hook alone
  changed five files; `seams.tsv` did not foresee that.
- `ExpiryPolicy` is thin: the two classes differ in one method body and a boolean would do. The
  page says so. `afterWrite` is the same two lines in both classes.
- `put(k, v, ttl)` under `AfterAccess`: the entry's own ttl is what a read re-arms. An entry put
  with ttl 0 in an after-access cache never expires. Not on the page as a decision row.
- Under `AfterAccess` every hit pushes a heap pair: a read is O(log n) and stale pairs grow until a
  write or a sweep (1001 pairs after 1000 reads, measured). The cure (re-push on surfacing) is told,
  not built. `get` does not sweep, so a read-only workload never shrinks the heap.
- Stale pairs of evicted or far-deadline entries stay in the heap until their own deadline. No bound
  on heap size is enforced or measured beyond the one run.
- `size()` counts expired entries not yet cleared. Decided, stated on the page and in the comment.
- `now + ttl` can overflow for a huge ttl; not guarded.
- `ClockPolicy` was REWRITTEN (array to linked ring), the largest change to a stage-two file.
  `RulesMain` prints the same and the oracle's CLOCK model was not changed, but the CLOCK drawing
  and file notes on unit two's page describe the array; that page was not touched.
- The LFU stale-`lowest` failure cannot be reached through this stage's cache (a removal makes
  room, so no eviction follows without an insert). It is shown by driving the rule by hand; the
  page says so.
- FIFO's "0 keys compared" counts `equals` calls; `LinkedHashSet` matches the same object by
  identity first. The memory cost of the set against the array is stated from the classes, not
  measured.
- Step 1's run cannot show an expiry at all (that is its point); its VERDICT only says the entry
  was served.
- VERDICT lines of the "broken" teaching runs say PASS when the breakage the page describes
  happened (as unit two's did). A reader may find PASS on a broken run odd.
- For a bounded `sweep` the oracle's model FOLLOWS the cache (it checks each removed key had
  expired and the count is true); it does not predict which keys go first.
- I4 is checked by the oracle around each `get`, not by reading `audit()` alone.
- The rebuild grader needs `audit()` to expose `now`, `deadlines`, `heap` in fixed forms, which
  constrains the learner's design; 30 minutes for the whole of this stage may be short.
- `getAverage()` reference is the O(n) loop with a cast to `Number`; the O(1) variant has no grader.
- The stepper marks an expired, still-held entry with the hatched "stale" box style; its `evicted`
  field is never used, so a leaving key shows as "left: A" in the result line, not as a gone box.
- `lab/u03/before/` is a copy of stage two's product and three recordings; it goes stale if stage
  two is corrected. Lab driver files have lines over 84 columns; they are pointed at, not shown.
- V3.05 (timer wheel) is one table row with a link; S6 (memory) is one paragraph read off the code.
- No evidence sentence (which companies ask this) is on the page: `research/DELTA.md` was not read.
- The date: the machine's clock reads 2026-10-02; the session was told today is 2026-10-03.
- Reading grade and term checks are quiet; whether the derivation reads well is for the learner.
- Scorecard movement not computed; no FLOOR lines written (due after the last unit).
- The session's dollar cost was not measured from inside it; `prep/chain.js` prices it.
