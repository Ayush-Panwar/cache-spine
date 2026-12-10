# stage-09-depend — what changed since stage-08-store

Recorded by `node ../record-diff.js` at 2026-10-03T08:50:36Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `BytesMain.java` | same | unchanged |
| `DependMain.java` | new | 93 lines, all new |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LoadingMain.java` | same | unchanged |
| `Main.java` | changed | +3 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `models/Audit.java` | changed | +2 added, ~0 changed, -0 removed |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/DependencyGraph.java` | new | 125 lines, all new |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | same | unchanged |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/RemovalEvent.java` | same | unchanged |
| `models/StoreWrite.java` | same | unchanged |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | changed | +112 added, ~3 changed, -1 removed |
| `services/CacheBuilder.java` | changed | +10 added, ~0 changed, -0 removed |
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
| `strategies/WriteBehind.java` | same | unchanged |
| `strategies/WritePolicy.java` | same | unchanged |
| `strategies/WriteThrough.java` | same | unchanged |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/BytesMain.txt`
- `lab/entries/DependMain.txt`
- `lab/entries/ExitsMain.txt`
- `lab/entries/ExpiryMain.txt`
- `lab/entries/LoadingMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/StoreMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u09-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u09/drill/Absorb.java`
- `lab/u09/drill/Grade.java`
- `lab/u09/drill/absorb.sh`
- `lab/u09/drill/grade.sh`
- `lab/u09/drill/reference/models/DependencyGraph.java`
- `lab/u09/drivers/Interactions.java`
- `lab/u09/drivers/Orders.java`
- `lab/u09/drivers/Trace.java`
- `lab/u09/drivers/WrongRun.java`
- `lab/u09/out/BytesMain.class`
- `lab/u09/out/DependMain.class`
- `lab/u09/out/ExitsMain.class`
- `lab/u09/out/ExpiryMain.class`
- `lab/u09/out/LoadingMain.class`
- `lab/u09/out/Main.class`
- `lab/u09/out/RulesMain.class`
- `lab/u09/out/StoreMain$1.class`
- `lab/u09/out/StoreMain.class`
- `lab/u09/out/ThreadsMain$Body.class`
- `lab/u09/out/ThreadsMain.class`
- `lab/u09/out/lab/oracle/Invariants.class`
- `lab/u09/out/lab/oracle/RandomOps$1.class`
- `lab/u09/out/lab/oracle/RandomOps$Body.class`
- `lab/u09/out/lab/oracle/RandomOps.class`
- `lab/u09/out/lab/u09/drivers/Interactions.class`
- `lab/u09/out/lab/u09/drivers/Orders.class`
- `lab/u09/out/lab/u09/drivers/Trace.class`
- `lab/u09/out/lab/u09/drivers/WrongRun$1.class`
- `lab/u09/out/lab/u09/drivers/WrongRun$2.class`
- `lab/u09/out/lab/u09/drivers/WrongRun$Subject.class`
- `lab/u09/out/lab/u09/drivers/WrongRun.class`
- `lab/u09/out/lab/u09/steps/Out.class`
- `lab/u09/out/lab/u09/steps/s1/Cache.class`
- `lab/u09/out/lab/u09/steps/s1/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s1/Run.class`
- `lab/u09/out/lab/u09/steps/s2/Cache.class`
- `lab/u09/out/lab/u09/steps/s2/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s2/DependencyGraph.class`
- `lab/u09/out/lab/u09/steps/s2/Run.class`
- `lab/u09/out/lab/u09/steps/s3/Cache.class`
- `lab/u09/out/lab/u09/steps/s3/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s3/DependencyGraph.class`
- `lab/u09/out/lab/u09/steps/s3/Run.class`
- `lab/u09/out/lab/u09/steps/s4/Cache.class`
- `lab/u09/out/lab/u09/steps/s4/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s4/Run.class`
- `lab/u09/out/lab/u09/steps/s5/Cache.class`
- `lab/u09/out/lab/u09/steps/s5/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s5/Run.class`
- `lab/u09/out/lab/u09/steps/s6/Cache.class`
- `lab/u09/out/lab/u09/steps/s6/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s6/DependencyGraph.class`
- `lab/u09/out/lab/u09/steps/s6/Run.class`
- `lab/u09/out/lab/u09/steps/s7/Cache.class`
- `lab/u09/out/lab/u09/steps/s7/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s7/Run.class`
- `lab/u09/out/lab/u09/steps/s8/Cache.class`
- `lab/u09/out/lab/u09/steps/s8/CacheBuilder.class`
- `lab/u09/out/lab/u09/steps/s8/Run.class`
- `lab/u09/out/lab/u09/wrong/Cache.class`
- `lab/u09/out/lab/u09/wrong/CacheBuilder.class`
- `lab/u09/out/lab/u09/wrong/DependencyGraph.class`
- `lab/u09/out/models/Audit.class`
- `lab/u09/out/models/CacheStats.class`
- `lab/u09/out/models/Clock.class`
- `lab/u09/out/models/DependencyGraph.class`
- `lab/u09/out/models/ExpiryHeap$Due.class`
- `lab/u09/out/models/ExpiryHeap.class`
- `lab/u09/out/models/Load.class`
- `lab/u09/out/models/ManualClock.class`
- `lab/u09/out/models/Node.class`
- `lab/u09/out/models/NodeList$1.class`
- `lab/u09/out/models/NodeList.class`
- `lab/u09/out/models/RemovalCause.class`
- `lab/u09/out/models/RemovalEvent.class`
- `lab/u09/out/models/StoreWrite.class`
- `lab/u09/out/repository/MapStore.class`
- `lab/u09/out/repository/Store.class`
- `lab/u09/out/services/Cache.class`
- `lab/u09/out/services/CacheBuilder.class`
- `lab/u09/out/strategies/ClockPolicy$1.class`
- `lab/u09/out/strategies/ClockPolicy.class`
- `lab/u09/out/strategies/EvictionPolicy.class`
- `lab/u09/out/strategies/ExpireAfterAccess.class`
- `lab/u09/out/strategies/ExpireAfterWrite.class`
- `lab/u09/out/strategies/ExpiryPolicy.class`
- `lab/u09/out/strategies/FifoPolicy.class`
- `lab/u09/out/strategies/LfuPolicy$1.class`
- `lab/u09/out/strategies/LfuPolicy.class`
- `lab/u09/out/strategies/Loader.class`
- `lab/u09/out/strategies/LruPolicy.class`
- `lab/u09/out/strategies/Policies.class`
- `lab/u09/out/strategies/RemovalListener.class`
- `lab/u09/out/strategies/Weigher.class`
- `lab/u09/out/strategies/WriteBehind.class`
- `lab/u09/out/strategies/WritePolicy.class`
- `lab/u09/out/strategies/WriteThrough.class`
- `lab/u09/run-all.sh`
- `lab/u09/runs/absorb-before.txt`
- `lab/u09/runs/absorb-reference.txt`
- `lab/u09/runs/depend.txt`
- `lab/u09/runs/grade-reference.txt`
- `lab/u09/runs/interactions.txt`
- `lab/u09/runs/main.txt`
- `lab/u09/runs/oracle.txt`
- `lab/u09/runs/orders.txt`
- `lab/u09/runs/s1.txt`
- `lab/u09/runs/s2.txt`
- `lab/u09/runs/s3.txt`
- `lab/u09/runs/s4.txt`
- `lab/u09/runs/s5.txt`
- `lab/u09/runs/s6.txt`
- `lab/u09/runs/s7.txt`
- `lab/u09/runs/s8-is-the-stage.txt`
- `lab/u09/runs/s8.txt`
- `lab/u09/runs/trace-depend.json`
- `lab/u09/runs/trace.txt`
- `lab/u09/runs/wrong.txt`
- `lab/u09/steps/Out.java`
- `lab/u09/steps/grow.js`
- `lab/u09/steps/s1/Cache.java`
- `lab/u09/steps/s1/CacheBuilder.java`
- `lab/u09/steps/s1/Run.java`
- `lab/u09/steps/s2/Cache.java`
- `lab/u09/steps/s2/CacheBuilder.java`
- `lab/u09/steps/s2/DependencyGraph.java`
- `lab/u09/steps/s2/Run.java`
- `lab/u09/steps/s3/Cache.java`
- `lab/u09/steps/s3/CacheBuilder.java`
- `lab/u09/steps/s3/DependencyGraph.java`
- `lab/u09/steps/s3/Run.java`
- `lab/u09/steps/s4/Cache.java`
- `lab/u09/steps/s4/CacheBuilder.java`
- `lab/u09/steps/s4/Run.java`
- `lab/u09/steps/s5/Cache.java`
- `lab/u09/steps/s5/CacheBuilder.java`
- `lab/u09/steps/s5/Run.java`
- `lab/u09/steps/s6/Cache.java`
- `lab/u09/steps/s6/CacheBuilder.java`
- `lab/u09/steps/s6/DependencyGraph.java`
- `lab/u09/steps/s6/Run.java`
- `lab/u09/steps/s7/Cache.java`
- `lab/u09/steps/s7/CacheBuilder.java`
- `lab/u09/steps/s7/Run.java`
- `lab/u09/steps/s8/Cache.java`
- `lab/u09/steps/s8/CacheBuilder.java`
- `lab/u09/steps/s8/Run.java`
- `lab/u09/wrong/Cache.java`
- `lab/u09/wrong/CacheBuilder.java`
- `lab/u09/wrong/DependencyGraph.java`
