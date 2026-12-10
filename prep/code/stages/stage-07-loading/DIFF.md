# stage-07-loading — what changed since stage-06-bytes

Recorded by `node ../record-diff.js` at 2026-10-03T08:53:14Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `BytesMain.java` | same | unchanged |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LoadingMain.java` | new | 124 lines, all new |
| `Main.java` | changed | +3 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `models/Audit.java` | changed | +3 added, ~0 changed, -0 removed |
| `models/CacheStats.java` | changed | +4 added, ~0 changed, -0 removed |
| `models/Clock.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/Load.java` | new | 32 lines, all new |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | same | unchanged |
| `services/Cache.java` | changed | +86 added, ~4 changed, -0 removed |
| `services/CacheBuilder.java` | changed | +14 added, ~0 changed, -0 removed |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | new | 9 lines, all new |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/Policies.java` | same | unchanged |
| `strategies/RemovalListener.java` | same | unchanged |
| `strategies/Weigher.java` | same | unchanged |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/BytesMain.txt`
- `lab/entries/ExitsMain.txt`
- `lab/entries/ExpiryMain.txt`
- `lab/entries/LoadingMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u07-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u07/drill/Absorb.java`
- `lab/u07/drill/Grade.java`
- `lab/u07/drill/absorb.sh`
- `lab/u07/drill/grade.sh`
- `lab/u07/drill/reference/services/Cache.java`
- `lab/u07/drivers/Budget.java`
- `lab/u07/drivers/Expiry.java`
- `lab/u07/drivers/Trace.java`
- `lab/u07/drivers/WrongRun.java`
- `lab/u07/grow-steps.js`
- `lab/u07/out/BytesMain.class`
- `lab/u07/out/BytesMain.txt`
- `lab/u07/out/ExitsMain.class`
- `lab/u07/out/ExitsMain.txt`
- `lab/u07/out/ExpiryMain.class`
- `lab/u07/out/ExpiryMain.txt`
- `lab/u07/out/LoadingMain.class`
- `lab/u07/out/Main.class`
- `lab/u07/out/RulesMain.class`
- `lab/u07/out/RulesMain.txt`
- `lab/u07/out/ThreadsMain$Body.class`
- `lab/u07/out/ThreadsMain.class`
- `lab/u07/out/ThreadsMain.txt`
- `lab/u07/out/lab/oracle/Invariants.class`
- `lab/u07/out/lab/oracle/RandomOps$1.class`
- `lab/u07/out/lab/oracle/RandomOps$Body.class`
- `lab/u07/out/lab/oracle/RandomOps.class`
- `lab/u07/out/lab/u07/drivers/Budget.class`
- `lab/u07/out/lab/u07/drivers/Expiry.class`
- `lab/u07/out/lab/u07/drivers/Trace.class`
- `lab/u07/out/lab/u07/drivers/WrongRun.class`
- `lab/u07/out/lab/u07/steps/s0/Cache.class`
- `lab/u07/out/lab/u07/steps/s0/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s1/Cache.class`
- `lab/u07/out/lab/u07/steps/s1/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s1/Run.class`
- `lab/u07/out/lab/u07/steps/s2/Cache.class`
- `lab/u07/out/lab/u07/steps/s2/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s2/Run.class`
- `lab/u07/out/lab/u07/steps/s3/Cache.class`
- `lab/u07/out/lab/u07/steps/s3/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s3/Load.class`
- `lab/u07/out/lab/u07/steps/s3/Run.class`
- `lab/u07/out/lab/u07/steps/s4/Cache.class`
- `lab/u07/out/lab/u07/steps/s4/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s4/Load.class`
- `lab/u07/out/lab/u07/steps/s4/Run.class`
- `lab/u07/out/lab/u07/steps/s5/Cache.class`
- `lab/u07/out/lab/u07/steps/s5/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s5/Load.class`
- `lab/u07/out/lab/u07/steps/s5/Run.class`
- `lab/u07/out/lab/u07/steps/s6/Cache.class`
- `lab/u07/out/lab/u07/steps/s6/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s6/Run.class`
- `lab/u07/out/lab/u07/steps/s7/Cache.class`
- `lab/u07/out/lab/u07/steps/s7/CacheBuilder.class`
- `lab/u07/out/lab/u07/steps/s7/Run.class`
- `lab/u07/out/lab/u07/wrong/Cache.class`
- `lab/u07/out/lab/u07/wrong/CacheBuilder.class`
- `lab/u07/out/models/Audit.class`
- `lab/u07/out/models/CacheStats.class`
- `lab/u07/out/models/Clock.class`
- `lab/u07/out/models/ExpiryHeap$Due.class`
- `lab/u07/out/models/ExpiryHeap.class`
- `lab/u07/out/models/Load.class`
- `lab/u07/out/models/ManualClock.class`
- `lab/u07/out/models/Node.class`
- `lab/u07/out/models/NodeList$1.class`
- `lab/u07/out/models/NodeList.class`
- `lab/u07/out/models/RemovalCause.class`
- `lab/u07/out/models/RemovalEvent.class`
- `lab/u07/out/s6-stderr.txt`
- `lab/u07/out/services/Cache.class`
- `lab/u07/out/services/CacheBuilder.class`
- `lab/u07/out/strategies/ClockPolicy$1.class`
- `lab/u07/out/strategies/ClockPolicy.class`
- `lab/u07/out/strategies/EvictionPolicy.class`
- `lab/u07/out/strategies/ExpireAfterAccess.class`
- `lab/u07/out/strategies/ExpireAfterWrite.class`
- `lab/u07/out/strategies/ExpiryPolicy.class`
- `lab/u07/out/strategies/FifoPolicy.class`
- `lab/u07/out/strategies/LfuPolicy$1.class`
- `lab/u07/out/strategies/LfuPolicy.class`
- `lab/u07/out/strategies/Loader.class`
- `lab/u07/out/strategies/LruPolicy.class`
- `lab/u07/out/strategies/Policies.class`
- `lab/u07/out/strategies/RemovalListener.class`
- `lab/u07/out/strategies/Weigher.class`
- `lab/u07/run-all.sh`
- `lab/u07/runs/absorb-before.txt`
- `lab/u07/runs/absorb-reference.txt`
- `lab/u07/runs/budget.txt`
- `lab/u07/runs/expiry.txt`
- `lab/u07/runs/grade-reference.txt`
- `lab/u07/runs/loading.txt`
- `lab/u07/runs/main.txt`
- `lab/u07/runs/oracle.txt`
- `lab/u07/runs/s1.txt`
- `lab/u07/runs/s2.txt`
- `lab/u07/runs/s3.txt`
- `lab/u07/runs/s4.txt`
- `lab/u07/runs/s5.txt`
- `lab/u07/runs/s6.txt`
- `lab/u07/runs/s7.txt`
- `lab/u07/runs/same.txt`
- `lab/u07/runs/tower.txt`
- `lab/u07/runs/trace.json`
- `lab/u07/runs/trace.txt`
- `lab/u07/runs/wrong.txt`
- `lab/u07/steps/s0/Cache.java`
- `lab/u07/steps/s0/CacheBuilder.java`
- `lab/u07/steps/s1/Cache.java`
- `lab/u07/steps/s1/CacheBuilder.java`
- `lab/u07/steps/s1/Run.java`
- `lab/u07/steps/s2/Cache.java`
- `lab/u07/steps/s2/CacheBuilder.java`
- `lab/u07/steps/s2/Run.java`
- `lab/u07/steps/s3/Cache.java`
- `lab/u07/steps/s3/CacheBuilder.java`
- `lab/u07/steps/s3/Load.java`
- `lab/u07/steps/s3/Run.java`
- `lab/u07/steps/s4/Cache.java`
- `lab/u07/steps/s4/CacheBuilder.java`
- `lab/u07/steps/s4/Load.java`
- `lab/u07/steps/s4/Run.java`
- `lab/u07/steps/s5/Cache.java`
- `lab/u07/steps/s5/CacheBuilder.java`
- `lab/u07/steps/s5/Load.java`
- `lab/u07/steps/s5/Run.java`
- `lab/u07/steps/s6/Cache.java`
- `lab/u07/steps/s6/CacheBuilder.java`
- `lab/u07/steps/s6/Run.java`
- `lab/u07/steps/s7/Cache.java`
- `lab/u07/steps/s7/CacheBuilder.java`
- `lab/u07/steps/s7/Run.java`
- `lab/u07/wrong/Cache.java`
- `lab/u07/wrong/CacheBuilder.java`
