# stage-03-expiry — what changed since stage-02-rules

Recorded by `node ../record-diff.js` at 2026-10-02T19:05:13Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `ExpiryMain.java` | new | 142 lines, all new |
| `Main.java` | changed | +17 added, ~2 changed, -2 removed |
| `RulesMain.java` | same | unchanged |
| `models/Entry.java` | changed | +4 added, ~0 changed, -0 removed |
| `models/ExpiryHeap.java` | new | 49 lines, all new |
| `services/Cache.java` | changed | +100 added, ~7 changed, -4 removed |
| `strategies/AfterAccess.java` | new | 17 lines, all new |
| `strategies/AfterWrite.java` | new | 17 lines, all new |
| `strategies/ClockPolicy.java` | changed | +43 added, ~7 changed, -20 removed |
| `strategies/EvictionPolicy.java` | changed | +3 added, ~0 changed, -0 removed |
| `strategies/ExpiryPolicy.java` | new | 15 lines, all new |
| `strategies/FifoPolicy.java` | changed | +10 added, ~3 changed, -1 removed |
| `strategies/LfuPolicy.java` | changed | +17 added, ~1 changed, -4 removed |
| `strategies/LruPolicy.java` | changed | +6 added, ~0 changed, -0 removed |
| `strategies/Policies.java` | same | unchanged |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/ExpiryMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u03-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u03/before/Main.java`
- `lab/u03/before/Main.txt`
- `lab/u03/before/RulesMain.java`
- `lab/u03/before/RulesMain.txt`
- `lab/u03/before/lab/oracle/Invariants.java`
- `lab/u03/before/lab/oracle/RandomOps.java`
- `lab/u03/before/models/Entry.java`
- `lab/u03/before/oracle.txt`
- `lab/u03/before/services/Cache.java`
- `lab/u03/before/strategies/ClockPolicy.java`
- `lab/u03/before/strategies/EvictionPolicy.java`
- `lab/u03/before/strategies/FifoPolicy.java`
- `lab/u03/before/strategies/LfuPolicy.java`
- `lab/u03/before/strategies/LruPolicy.java`
- `lab/u03/before/strategies/Policies.java`
- `lab/u03/drill/AverageCheck.java`
- `lab/u03/drill/absorb.sh`
- `lab/u03/drill/answer/services/Cache.java`
- `lab/u03/drill/grade.sh`
- `lab/u03/drivers/Trace.java`
- `lab/u03/run-all.sh`
- `lab/u03/runs/absorb-on-reference.txt`
- `lab/u03/runs/expiry-main.txt`
- `lab/u03/runs/grader-on-reference.txt`
- `lab/u03/runs/main-same.txt`
- `lab/u03/runs/main.txt`
- `lab/u03/runs/oracle-on-wrong.txt`
- `lab/u03/runs/rules-main.txt`
- `lab/u03/runs/s1.txt`
- `lab/u03/runs/s2-dead.txt`
- `lab/u03/runs/s2-ticks.txt`
- `lab/u03/runs/s3.txt`
- `lab/u03/runs/s4-clock-naive.txt`
- `lab/u03/runs/s4-clock.txt`
- `lab/u03/runs/s4-cost.txt`
- `lab/u03/runs/s4-fifo-queue.txt`
- `lab/u03/runs/s4-fifo-set.txt`
- `lab/u03/runs/s4-lfu-naive.txt`
- `lab/u03/runs/s4-lfu.txt`
- `lab/u03/runs/s4-lru.txt`
- `lab/u03/runs/s5-after.txt`
- `lab/u03/runs/s5-before.txt`
- `lab/u03/runs/s5-stale-wrong.txt`
- `lab/u03/runs/s5-stale.txt`
- `lab/u03/runs/s5-sweep.txt`
- `lab/u03/runs/s6-after.txt`
- `lab/u03/runs/s6-before.txt`
- `lab/u03/runs/s7.txt`
- `lab/u03/runs/trace-access.json`
- `lab/u03/runs/trace-write.json`
- `lab/u03/steps/s1/Run.java`
- `lab/u03/steps/s1/models/Entry.java`
- `lab/u03/steps/s1/services/Cache.java`
- `lab/u03/steps/s2/Dead.java`
- `lab/u03/steps/s2/Ticks.java`
- `lab/u03/steps/s2/services/Cache.java`
- `lab/u03/steps/s3/Run.java`
- `lab/u03/steps/s3/services/Cache.java`
- `lab/u03/steps/s4/Clock.java`
- `lab/u03/steps/s4/Fifo.java`
- `lab/u03/steps/s4/Lfu.java`
- `lab/u03/steps/s4/services/Cache.java`
- `lab/u03/steps/s4/strategies/ClockPolicy.java`
- `lab/u03/steps/s4/strategies/FifoPolicy.java`
- `lab/u03/steps/s4/strategies/LfuPolicy.java`
- `lab/u03/steps/s5/After.java`
- `lab/u03/steps/s5/Before.java`
- `lab/u03/steps/s5/Stale.java`
- `lab/u03/steps/s5/Sweep.java`
- `lab/u03/steps/s6/After.java`
- `lab/u03/steps/s6/Before.java`
- `lab/u03/steps/s7/Run.java`
- `lab/u03/wrong/services/Cache.java`
