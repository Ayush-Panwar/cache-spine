# stage-08-store — what changed since stage-07-loading

Recorded by `node ../record-diff.js` at 2026-10-03T08:49:04Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `BytesMain.java` | same | unchanged |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LoadingMain.java` | same | unchanged |
| `Main.java` | changed | +6 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | new | 96 lines, all new |
| `ThreadsMain.java` | same | unchanged |
| `models/Audit.java` | changed | +3 added, ~0 changed, -0 removed |
| `models/CacheStats.java` | changed | +2 added, ~0 changed, -0 removed |
| `models/Clock.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/RemovalEvent.java` | same | unchanged |
| `models/StoreWrite.java` | new | 17 lines, all new |
| `repository/MapStore.java` | new | 36 lines, all new |
| `repository/Store.java` | new | 13 lines, all new |
| `services/Cache.java` | changed | +133 added, ~1 changed, -0 removed |
| `services/CacheBuilder.java` | changed | +26 added, ~0 changed, -0 removed |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/Policies.java` | same | unchanged |
| `strategies/RemovalListener.java` | same | unchanged |
| `strategies/Weigher.java` | same | unchanged |
| `strategies/WriteBehind.java` | new | 17 lines, all new |
| `strategies/WritePolicy.java` | new | 11 lines, all new |
| `strategies/WriteThrough.java` | new | 8 lines, all new |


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
- `lab/entries/StoreMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u08-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u08/drill/Absorb.java`
- `lab/u08/drill/Grade.java`
- `lab/u08/drill/absorb.sh`
- `lab/u08/drill/grade.sh`
- `lab/u08/drill/reference/services/Cache.java`
- `lab/u08/drivers/Interactions.java`
- `lab/u08/drivers/Trace.java`
- `lab/u08/drivers/WrongRun.java`
- `lab/u08/lines.js`
- `lab/u08/make-steps.js`
- `lab/u08/out/BytesMain.class`
- `lab/u08/out/ExitsMain.class`
- `lab/u08/out/ExpiryMain.class`
- `lab/u08/out/LoadingMain.class`
- `lab/u08/out/Main.class`
- `lab/u08/out/RulesMain.class`
- `lab/u08/out/StoreMain$1.class`
- `lab/u08/out/StoreMain.class`
- `lab/u08/out/ThreadsMain$Body.class`
- `lab/u08/out/ThreadsMain.class`
- `lab/u08/out/lab/oracle/Invariants.class`
- `lab/u08/out/lab/oracle/RandomOps$1.class`
- `lab/u08/out/lab/oracle/RandomOps$Body.class`
- `lab/u08/out/lab/oracle/RandomOps.class`
- `lab/u08/out/lab/u08/drivers/Interactions$1.class`
- `lab/u08/out/lab/u08/drivers/Interactions$2.class`
- `lab/u08/out/lab/u08/drivers/Interactions$3.class`
- `lab/u08/out/lab/u08/drivers/Interactions.class`
- `lab/u08/out/lab/u08/drivers/Trace.class`
- `lab/u08/out/lab/u08/drivers/WrongRun.class`
- `lab/u08/out/lab/u08/steps/Gate.class`
- `lab/u08/out/lab/u08/steps/s1/Cache.class`
- `lab/u08/out/lab/u08/steps/s1/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s1/Run.class`
- `lab/u08/out/lab/u08/steps/s2/Cache.class`
- `lab/u08/out/lab/u08/steps/s2/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s2/Run.class`
- `lab/u08/out/lab/u08/steps/s3/Cache.class`
- `lab/u08/out/lab/u08/steps/s3/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s3/Run.class`
- `lab/u08/out/lab/u08/steps/s4/Cache.class`
- `lab/u08/out/lab/u08/steps/s4/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s4/Run.class`
- `lab/u08/out/lab/u08/steps/s5/Cache.class`
- `lab/u08/out/lab/u08/steps/s5/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s5/Run.class`
- `lab/u08/out/lab/u08/steps/s6/Cache.class`
- `lab/u08/out/lab/u08/steps/s6/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s6/Run$1.class`
- `lab/u08/out/lab/u08/steps/s6/Run.class`
- `lab/u08/out/lab/u08/steps/s7/Cache.class`
- `lab/u08/out/lab/u08/steps/s7/CacheBuilder.class`
- `lab/u08/out/lab/u08/steps/s7/Run$1.class`
- `lab/u08/out/lab/u08/steps/s7/Run.class`
- `lab/u08/out/models/Audit.class`
- `lab/u08/out/models/CacheStats.class`
- `lab/u08/out/models/Clock.class`
- `lab/u08/out/models/ExpiryHeap$Due.class`
- `lab/u08/out/models/ExpiryHeap.class`
- `lab/u08/out/models/Load.class`
- `lab/u08/out/models/ManualClock.class`
- `lab/u08/out/models/Node.class`
- `lab/u08/out/models/NodeList$1.class`
- `lab/u08/out/models/NodeList.class`
- `lab/u08/out/models/RemovalCause.class`
- `lab/u08/out/models/RemovalEvent.class`
- `lab/u08/out/models/StoreWrite.class`
- `lab/u08/out/repository/MapStore.class`
- `lab/u08/out/repository/Store.class`
- `lab/u08/out/services/Cache.class`
- `lab/u08/out/services/CacheBuilder.class`
- `lab/u08/out/strategies/ClockPolicy$1.class`
- `lab/u08/out/strategies/ClockPolicy.class`
- `lab/u08/out/strategies/EvictionPolicy.class`
- `lab/u08/out/strategies/ExpireAfterAccess.class`
- `lab/u08/out/strategies/ExpireAfterWrite.class`
- `lab/u08/out/strategies/ExpiryPolicy.class`
- `lab/u08/out/strategies/FifoPolicy.class`
- `lab/u08/out/strategies/LfuPolicy$1.class`
- `lab/u08/out/strategies/LfuPolicy.class`
- `lab/u08/out/strategies/Loader.class`
- `lab/u08/out/strategies/LruPolicy.class`
- `lab/u08/out/strategies/Policies.class`
- `lab/u08/out/strategies/RemovalListener.class`
- `lab/u08/out/strategies/Weigher.class`
- `lab/u08/out/strategies/WriteBehind.class`
- `lab/u08/out/strategies/WritePolicy.class`
- `lab/u08/out/strategies/WriteThrough.class`
- `lab/u08/run-all.sh`
- `lab/u08/runs/absorb-before.txt`
- `lab/u08/runs/absorb-reference.txt`
- `lab/u08/runs/grade-reference.txt`
- `lab/u08/runs/interactions.txt`
- `lab/u08/runs/main.txt`
- `lab/u08/runs/oracle.txt`
- `lab/u08/runs/s1.txt`
- `lab/u08/runs/s2.txt`
- `lab/u08/runs/s3.txt`
- `lab/u08/runs/s4.txt`
- `lab/u08/runs/s5.txt`
- `lab/u08/runs/s6.txt`
- `lab/u08/runs/s7-is-the-stage.txt`
- `lab/u08/runs/s7.txt`
- `lab/u08/runs/store.txt`
- `lab/u08/runs/trace-store.json`
- `lab/u08/runs/trace.txt`
- `lab/u08/runs/wrong.txt`
- `lab/u08/steps/Gate.java`
- `lab/u08/steps/s1/Cache.java`
- `lab/u08/steps/s1/CacheBuilder.java`
- `lab/u08/steps/s1/Run.java`
- `lab/u08/steps/s2/Cache.java`
- `lab/u08/steps/s2/CacheBuilder.java`
- `lab/u08/steps/s2/Run.java`
- `lab/u08/steps/s3/Cache.java`
- `lab/u08/steps/s3/CacheBuilder.java`
- `lab/u08/steps/s3/Run.java`
- `lab/u08/steps/s4/Cache.java`
- `lab/u08/steps/s4/CacheBuilder.java`
- `lab/u08/steps/s4/Run.java`
- `lab/u08/steps/s5/Cache.java`
- `lab/u08/steps/s5/CacheBuilder.java`
- `lab/u08/steps/s5/Run.java`
- `lab/u08/steps/s6/Cache.java`
- `lab/u08/steps/s6/CacheBuilder.java`
- `lab/u08/steps/s6/Run.java`
- `lab/u08/steps/s7/Cache.java`
- `lab/u08/steps/s7/CacheBuilder.java`
- `lab/u08/steps/s7/Run.java`
