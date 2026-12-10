# stage-02-rules — what changed since stage-01-core

Recorded by `node ../record-diff.js` at 2026-10-02T18:01:45Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `Main.java` | changed | +15 added, ~2 changed, -3 removed |
| `RulesMain.java` | new | 106 lines, all new |
| `models/Entry.java` | changed | +0 added, ~1 changed, -2 removed |
| `services/Cache.java` | changed | +28 added, ~14 changed, -23 removed |
| `strategies/ClockPolicy.java` | new | 72 lines, all new |
| `strategies/EvictionPolicy.java` | new | 26 lines, all new |
| `strategies/FifoPolicy.java` | new | 36 lines, all new |
| `strategies/LfuPolicy.java` | new | 77 lines, all new |
| `strategies/LruPolicy.java` | new | 85 lines, all new |
| `strategies/Policies.java` | new | 27 lines, all new |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u02-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u02/before/Main.java`
- `lab/u02/before/Main.txt`
- `lab/u02/before/lab/oracle/Invariants.java`
- `lab/u02/before/lab/oracle/RandomOps.java`
- `lab/u02/before/models/Entry.java`
- `lab/u02/before/oracle.txt`
- `lab/u02/before/services/Cache.java`
- `lab/u02/drill/absorb.sh`
- `lab/u02/drill/answer/strategies/MruPolicy.java`
- `lab/u02/drill/answer/strategies/Policies.java`
- `lab/u02/drill/grade.sh`
- `lab/u02/drivers/Trace.java`
- `lab/u02/run-all.sh`
- `lab/u02/runs/absorb-on-reference.txt`
- `lab/u02/runs/grader-on-reference.txt`
- `lab/u02/runs/main-same.txt`
- `lab/u02/runs/main.txt`
- `lab/u02/runs/oracle-on-wrong.txt`
- `lab/u02/runs/rules-main.txt`
- `lab/u02/runs/s1-cost.txt`
- `lab/u02/runs/s1.txt`
- `lab/u02/runs/s2-moved.txt`
- `lab/u02/runs/s2-same.txt`
- `lab/u02/runs/s3.txt`
- `lab/u02/runs/s4-after.txt`
- `lab/u02/runs/s4-before.txt`
- `lab/u02/runs/s4-cost.txt`
- `lab/u02/runs/s5.txt`
- `lab/u02/runs/s6.txt`
- `lab/u02/runs/s7-wrong.txt`
- `lab/u02/runs/trace-clock.json`
- `lab/u02/runs/trace-fifo.json`
- `lab/u02/runs/trace-lfu.json`
- `lab/u02/runs/trace-lru.json`
- `lab/u02/runs/trace-switch.json`
- `lab/u02/steps/s1/Run.java`
- `lab/u02/steps/s1/services/Cache.java`
- `lab/u02/steps/s2/models/Entry.java`
- `lab/u02/steps/s2/services/Cache.java`
- `lab/u02/steps/s2/strategies/EvictionPolicy.java`
- `lab/u02/steps/s2/strategies/LruPolicy.java`
- `lab/u02/steps/s3/Run.java`
- `lab/u02/steps/s3/strategies/FifoPolicy.java`
- `lab/u02/steps/s4/After.java`
- `lab/u02/steps/s4/Before.java`
- `lab/u02/steps/s4/LrmPolicy.java`
- `lab/u02/steps/s5/Run.java`
- `lab/u02/steps/s6/Run.java`
- `lab/u02/steps/s7/Run.java`
- `lab/u02/wrong/services/Cache.java`
