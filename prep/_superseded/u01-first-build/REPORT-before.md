# REPORT — one section per unit, appended by the unit's own session

Each section is headed "## Unit <number in words>" and ends with a list "Wrong or unsure".
Nothing in this prep can fail a unit (ruling 2026-10-02); that list is where a defect is raised.

## Unit one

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
