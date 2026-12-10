# stage-06-bytes — what changed since stage-05-exits

Recorded by `node ../record-diff.js` at 2026-10-03T07:11:28Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `BytesMain.java` | new | 66 lines, all new |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `Main.java` | changed | +3 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `models/Audit.java` | changed | +2 added, ~0 changed, -0 removed |
| `models/CacheStats.java` | changed | +2 added, ~0 changed, -0 removed |
| `models/Clock.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | same | unchanged |
| `services/Cache.java` | changed | +39 added, ~2 changed, -1 removed |
| `services/CacheBuilder.java` | changed | +11 added, ~0 changed, -0 removed |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/Policies.java` | same | unchanged |
| `strategies/RemovalListener.java` | same | unchanged |
| `strategies/Weigher.java` | new | 9 lines, all new |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/BytesMain.txt`
- `lab/entries/ExitsMain.txt`
- `lab/entries/ExpiryMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u06-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u06/drill/Absorb.java`
- `lab/u06/drill/Grade.java`
- `lab/u06/drill/absorb.sh`
- `lab/u06/drill/grade.sh`
- `lab/u06/drill/reference/services/Cache.java`
- `lab/u06/drivers/Interactions.java`
- `lab/u06/drivers/Liar.java`
- `lab/u06/drivers/Trace.java`
- `lab/u06/drivers/WrongRun.java`
- `lab/u06/out/BytesMain.class`
- `lab/u06/out/ExitsMain.class`
- `lab/u06/out/ExpiryMain.class`
- `lab/u06/out/Main.class`
- `lab/u06/out/RulesMain.class`
- `lab/u06/out/ThreadsMain$Body.class`
- `lab/u06/out/ThreadsMain.class`
- `lab/u06/out/lab/oracle/Invariants.class`
- `lab/u06/out/lab/oracle/RandomOps$1.class`
- `lab/u06/out/lab/oracle/RandomOps$Body.class`
- `lab/u06/out/lab/oracle/RandomOps.class`
- `lab/u06/out/lab/u06/drivers/Interactions.class`
- `lab/u06/out/lab/u06/drivers/Liar.class`
- `lab/u06/out/lab/u06/drivers/Trace.class`
- `lab/u06/out/lab/u06/drivers/WrongRun.class`
- `lab/u06/out/lab/u06/steps/Withholds.class`
- `lab/u06/out/lab/u06/steps/s1/Cache.class`
- `lab/u06/out/lab/u06/steps/s1/CacheBuilder.class`
- `lab/u06/out/lab/u06/steps/s1/Run.class`
- `lab/u06/out/lab/u06/steps/s2/Cache.class`
- `lab/u06/out/lab/u06/steps/s2/CacheBuilder.class`
- `lab/u06/out/lab/u06/steps/s2/Run.class`
- `lab/u06/out/lab/u06/steps/s3/Cache.class`
- `lab/u06/out/lab/u06/steps/s3/CacheBuilder.class`
- `lab/u06/out/lab/u06/steps/s3/Run.class`
- `lab/u06/out/lab/u06/steps/s4/Cache.class`
- `lab/u06/out/lab/u06/steps/s4/CacheBuilder.class`
- `lab/u06/out/lab/u06/steps/s4/Run.class`
- `lab/u06/out/lab/u06/steps/s5/Cache.class`
- `lab/u06/out/lab/u06/steps/s5/CacheBuilder.class`
- `lab/u06/out/lab/u06/steps/s5/Run.class`
- `lab/u06/out/lab/u06/wrong/Cache.class`
- `lab/u06/out/lab/u06/wrong/CacheBuilder.class`
- `lab/u06/out/models/Audit.class`
- `lab/u06/out/models/CacheStats.class`
- `lab/u06/out/models/Clock.class`
- `lab/u06/out/models/ExpiryHeap$Due.class`
- `lab/u06/out/models/ExpiryHeap.class`
- `lab/u06/out/models/ManualClock.class`
- `lab/u06/out/models/Node.class`
- `lab/u06/out/models/NodeList$1.class`
- `lab/u06/out/models/NodeList.class`
- `lab/u06/out/models/RemovalCause.class`
- `lab/u06/out/models/RemovalEvent.class`
- `lab/u06/out/services/Cache.class`
- `lab/u06/out/services/CacheBuilder.class`
- `lab/u06/out/strategies/ClockPolicy$1.class`
- `lab/u06/out/strategies/ClockPolicy.class`
- `lab/u06/out/strategies/EvictionPolicy.class`
- `lab/u06/out/strategies/ExpireAfterAccess.class`
- `lab/u06/out/strategies/ExpireAfterWrite.class`
- `lab/u06/out/strategies/ExpiryPolicy.class`
- `lab/u06/out/strategies/FifoPolicy.class`
- `lab/u06/out/strategies/LfuPolicy$1.class`
- `lab/u06/out/strategies/LfuPolicy.class`
- `lab/u06/out/strategies/LruPolicy.class`
- `lab/u06/out/strategies/Policies.class`
- `lab/u06/out/strategies/RemovalListener.class`
- `lab/u06/out/strategies/Weigher.class`
- `lab/u06/run-all.sh`
- `lab/u06/runs/absorb-before.txt`
- `lab/u06/runs/absorb-reference.txt`
- `lab/u06/runs/bytes.txt`
- `lab/u06/runs/grade-reference.txt`
- `lab/u06/runs/interactions.txt`
- `lab/u06/runs/liar.txt`
- `lab/u06/runs/main.txt`
- `lab/u06/runs/oracle.txt`
- `lab/u06/runs/s1.txt`
- `lab/u06/runs/s2.txt`
- `lab/u06/runs/s3.txt`
- `lab/u06/runs/s4.txt`
- `lab/u06/runs/s5-is-the-stage.txt`
- `lab/u06/runs/s5.txt`
- `lab/u06/runs/trace-bytes.json`
- `lab/u06/runs/trace.txt`
- `lab/u06/runs/wrong.txt`
- `lab/u06/steps/Withholds.java`
- `lab/u06/steps/s1/Cache.java`
- `lab/u06/steps/s1/CacheBuilder.java`
- `lab/u06/steps/s1/Run.java`
- `lab/u06/steps/s2/Cache.java`
- `lab/u06/steps/s2/CacheBuilder.java`
- `lab/u06/steps/s2/Run.java`
- `lab/u06/steps/s3/Cache.java`
- `lab/u06/steps/s3/CacheBuilder.java`
- `lab/u06/steps/s3/Run.java`
- `lab/u06/steps/s4/Cache.java`
- `lab/u06/steps/s4/CacheBuilder.java`
- `lab/u06/steps/s4/Run.java`
- `lab/u06/steps/s5/Cache.java`
- `lab/u06/steps/s5/CacheBuilder.java`
- `lab/u06/steps/s5/Run.java`
- `lab/u06/wrong/Cache.java`
- `lab/u06/wrong/CacheBuilder.java`
