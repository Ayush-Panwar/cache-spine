# stage-02-rules — what changed since stage-01-core

Recorded by `node ../record-diff.js` at 2026-10-03T06:37:32Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `Main.java` | changed | +6 added, ~0 changed, -0 removed |
| `RulesMain.java` | new | 48 lines, all new |
| `models/Audit.java` | changed | +0 added, ~1 changed, -0 removed |
| `models/Node.java` | changed | +3 added, ~1 changed, -0 removed |
| `models/NodeList.java` | changed | +11 added, ~0 changed, -0 removed |
| `services/Cache.java` | changed | +21 added, ~8 changed, -1 removed |
| `strategies/ClockPolicy.java` | new | 64 lines, all new |
| `strategies/EvictionPolicy.java` | new | 23 lines, all new |
| `strategies/FifoPolicy.java` | new | 24 lines, all new |
| `strategies/LfuPolicy.java` | new | 88 lines, all new |
| `strategies/LruPolicy.java` | new | 28 lines, all new |
| `strategies/Policies.java` | new | 21 lines, all new |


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
- `lab/u02/drill/Absorb.java`
- `lab/u02/drill/Grade.java`
- `lab/u02/drill/absorb.sh`
- `lab/u02/drill/grade.sh`
- `lab/u02/drill/reference/strategies/MruPolicy.java`
- `lab/u02/drill/reference/strategies/Policies.java`
- `lab/u02/drivers/Compare.java`
- `lab/u02/drivers/Spy.java`
- `lab/u02/drivers/Trace.java`
- `lab/u02/drivers/WrongRun.java`
- `lab/u02/out/Main.class`
- `lab/u02/out/RulesMain.class`
- `lab/u02/out/lab/oracle/Invariants.class`
- `lab/u02/out/lab/oracle/RandomOps$1.class`
- `lab/u02/out/lab/oracle/RandomOps.class`
- `lab/u02/out/lab/u02/drivers/Compare.class`
- `lab/u02/out/lab/u02/drivers/Spy.class`
- `lab/u02/out/lab/u02/drivers/Trace.class`
- `lab/u02/out/lab/u02/drivers/WrongRun.class`
- `lab/u02/out/lab/u02/steps/Spy.class`
- `lab/u02/out/lab/u02/steps/s1/Cache.class`
- `lab/u02/out/lab/u02/steps/s1/FifoCache.class`
- `lab/u02/out/lab/u02/steps/s1/Run.class`
- `lab/u02/out/lab/u02/steps/s2/Cache.class`
- `lab/u02/out/lab/u02/steps/s2/EvictionPolicy.class`
- `lab/u02/out/lab/u02/steps/s2/LruPolicy.class`
- `lab/u02/out/lab/u02/steps/s2/Run.class`
- `lab/u02/out/lab/u02/steps/s3/Cache.class`
- `lab/u02/out/lab/u02/steps/s3/Run.class`
- `lab/u02/out/lab/u02/steps/s4/FifoPolicy.class`
- `lab/u02/out/lab/u02/steps/s4/Run.class`
- `lab/u02/out/lab/u02/steps/s5/LfuPolicy$1.class`
- `lab/u02/out/lab/u02/steps/s5/LfuPolicy.class`
- `lab/u02/out/lab/u02/steps/s5/Run.class`
- `lab/u02/out/lab/u02/steps/s6/ClockPolicy$1.class`
- `lab/u02/out/lab/u02/steps/s6/ClockPolicy.class`
- `lab/u02/out/lab/u02/steps/s6/Run.class`
- `lab/u02/out/lab/u02/steps/s7/Policies.class`
- `lab/u02/out/lab/u02/steps/s7/Run.class`
- `lab/u02/out/lab/u02/steps/s8/Cache.class`
- `lab/u02/out/lab/u02/steps/s8/Run.class`
- `lab/u02/out/lab/u02/steps/s8need/Cache.class`
- `lab/u02/out/lab/u02/wrong/Cache.class`
- `lab/u02/out/models/Audit.class`
- `lab/u02/out/models/Node.class`
- `lab/u02/out/models/NodeList$1.class`
- `lab/u02/out/models/NodeList.class`
- `lab/u02/out/services/Cache.class`
- `lab/u02/out/strategies/ClockPolicy$1.class`
- `lab/u02/out/strategies/ClockPolicy.class`
- `lab/u02/out/strategies/EvictionPolicy.class`
- `lab/u02/out/strategies/FifoPolicy.class`
- `lab/u02/out/strategies/LfuPolicy$1.class`
- `lab/u02/out/strategies/LfuPolicy.class`
- `lab/u02/out/strategies/LruPolicy.class`
- `lab/u02/out/strategies/Policies.class`
- `lab/u02/run-all.sh`
- `lab/u02/runs/absorb-before.txt`
- `lab/u02/runs/absorb-reference.txt`
- `lab/u02/runs/compare.txt`
- `lab/u02/runs/grade-reference.txt`
- `lab/u02/runs/main.txt`
- `lab/u02/runs/need-s3.txt`
- `lab/u02/runs/need-s5.txt`
- `lab/u02/runs/need-s6.txt`
- `lab/u02/runs/oracle.txt`
- `lab/u02/runs/rules.txt`
- `lab/u02/runs/s1.txt`
- `lab/u02/runs/s2.txt`
- `lab/u02/runs/s3.txt`
- `lab/u02/runs/s4.txt`
- `lab/u02/runs/s5.txt`
- `lab/u02/runs/s6.txt`
- `lab/u02/runs/s7.txt`
- `lab/u02/runs/s8.txt`
- `lab/u02/runs/trace-clock.json`
- `lab/u02/runs/trace-fifo.json`
- `lab/u02/runs/trace-lfu.json`
- `lab/u02/runs/trace-lru.json`
- `lab/u02/runs/trace.txt`
- `lab/u02/runs/wrong.txt`
- `lab/u02/steps/Spy.java`
- `lab/u02/steps/s1/Cache.java`
- `lab/u02/steps/s1/FifoCache.java`
- `lab/u02/steps/s1/Run.java`
- `lab/u02/steps/s2/Cache.java`
- `lab/u02/steps/s2/EvictionPolicy.java`
- `lab/u02/steps/s2/LruPolicy.java`
- `lab/u02/steps/s2/Run.java`
- `lab/u02/steps/s3/Cache.java`
- `lab/u02/steps/s3/Run.java`
- `lab/u02/steps/s3need/Use.java`
- `lab/u02/steps/s4/FifoPolicy.java`
- `lab/u02/steps/s4/Run.java`
- `lab/u02/steps/s5/LfuPolicy.java`
- `lab/u02/steps/s5/Run.java`
- `lab/u02/steps/s6/ClockPolicy.java`
- `lab/u02/steps/s6/Run.java`
- `lab/u02/steps/s7/Policies.java`
- `lab/u02/steps/s7/Run.java`
- `lab/u02/steps/s8/Cache.java`
- `lab/u02/steps/s8/Run.java`
- `lab/u02/steps/s8need/Cache.java`
- `lab/u02/wrong/Cache.java`
