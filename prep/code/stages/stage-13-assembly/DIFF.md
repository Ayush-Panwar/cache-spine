# stage-13-assembly — what changed since stage-12-wrappers

Recorded by `node ../record-diff.js` at 2026-10-03T09:52:50Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `AssemblyMain.java` | new | 102 lines, all new |
| `BytesMain.java` | same | unchanged |
| `DepEvictMain.java` | same | unchanged |
| `DependMain.java` | same | unchanged |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LevelsMain.java` | same | unchanged |
| `LoadingMain.java` | same | unchanged |
| `Main.java` | changed | +3 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `WrappersMain.java` | same | unchanged |
| `models/Audit.java` | same | unchanged |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/DependencyGraph.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/FrequencySketch.java` | same | unchanged |
| `models/LevelSpec.java` | same | unchanged |
| `models/LevelStats.java` | same | unchanged |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | same | unchanged |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | same | unchanged |
| `models/StoreWrite.java` | same | unchanged |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | same | unchanged |
| `services/CacheBuilder.java` | changed | +25 added, ~0 changed, -0 removed |
| `services/CacheManager.java` | new | 32 lines, all new |
| `services/CommandLoop.java` | new | 69 lines, all new |
| `services/LeveledCache.java` | same | unchanged |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LeastImpactPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/ParentGuardPolicy.java` | same | unchanged |
| `strategies/PinningPolicy.java` | same | unchanged |
| `strategies/Policies.java` | same | unchanged |
| `strategies/PolicyWrapper.java` | same | unchanged |
| `strategies/RemovalListener.java` | same | unchanged |
| `strategies/TinyLfuPolicy.java` | same | unchanged |
| `strategies/Weigher.java` | same | unchanged |
| `strategies/WriteBehind.java` | same | unchanged |
| `strategies/WritePolicy.java` | same | unchanged |
| `strategies/WriteThrough.java` | same | unchanged |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/AssemblyMain.txt`
- `lab/entries/BytesMain.txt`
- `lab/entries/DepEvictMain.txt`
- `lab/entries/DependMain.txt`
- `lab/entries/ExitsMain.txt`
- `lab/entries/ExpiryMain.txt`
- `lab/entries/LevelsMain.txt`
- `lab/entries/LoadingMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/StoreMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/WrappersMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u13-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u13/drill/Absorb.java`
- `lab/u13/drill/Grade.java`
- `lab/u13/drill/absorb.sh`
- `lab/u13/drill/grade.sh`
- `lab/u13/drill/reference/services/TenantCaches.java`
- `lab/u13/drivers/AllOn.java`
- `lab/u13/drivers/Order.java`
- `lab/u13/drivers/Trace.java`
- `lab/u13/drivers/cost.js`
- `lab/u13/out/AssemblyMain.class`
- `lab/u13/out/BytesMain.class`
- `lab/u13/out/DepEvictMain.class`
- `lab/u13/out/DependMain.class`
- `lab/u13/out/ExitsMain.class`
- `lab/u13/out/ExpiryMain.class`
- `lab/u13/out/LevelsMain.class`
- `lab/u13/out/LoadingMain.class`
- `lab/u13/out/Main.class`
- `lab/u13/out/RulesMain.class`
- `lab/u13/out/StoreMain$1.class`
- `lab/u13/out/StoreMain.class`
- `lab/u13/out/ThreadsMain$Body.class`
- `lab/u13/out/ThreadsMain.class`
- `lab/u13/out/WrappersMain.class`
- `lab/u13/out/lab/oracle/Invariants.class`
- `lab/u13/out/lab/oracle/RandomOps$1.class`
- `lab/u13/out/lab/oracle/RandomOps$Body.class`
- `lab/u13/out/lab/oracle/RandomOps.class`
- `lab/u13/out/lab/u13/drivers/AllOn.class`
- `lab/u13/out/lab/u13/drivers/Order.class`
- `lab/u13/out/lab/u13/drivers/Trace.class`
- `lab/u13/out/lab/u13/steps/s1/Cache.class`
- `lab/u13/out/lab/u13/steps/s1/CacheBuilder.class`
- `lab/u13/out/lab/u13/steps/s1/Run$Use.class`
- `lab/u13/out/lab/u13/steps/s1/Run.class`
- `lab/u13/out/lab/u13/steps/s2/Cache.class`
- `lab/u13/out/lab/u13/steps/s2/CacheBuilder.class`
- `lab/u13/out/lab/u13/steps/s2/Run.class`
- `lab/u13/out/lab/u13/steps/s3/Run.class`
- `lab/u13/out/lab/u13/steps/s4/Run.class`
- `lab/u13/out/lab/u13/steps/s5/IfChainLoop.class`
- `lab/u13/out/lab/u13/steps/s5/Run.class`
- `lab/u13/out/lab/u13/steps/s6/Run.class`
- `lab/u13/out/lab/u13/wrong/CheckThenPutManager.class`
- `lab/u13/out/models/Audit.class`
- `lab/u13/out/models/CacheStats.class`
- `lab/u13/out/models/Clock.class`
- `lab/u13/out/models/DependencyGraph.class`
- `lab/u13/out/models/ExpiryHeap$Due.class`
- `lab/u13/out/models/ExpiryHeap.class`
- `lab/u13/out/models/FrequencySketch.class`
- `lab/u13/out/models/LevelSpec.class`
- `lab/u13/out/models/LevelStats.class`
- `lab/u13/out/models/Load.class`
- `lab/u13/out/models/ManualClock.class`
- `lab/u13/out/models/Node.class`
- `lab/u13/out/models/NodeList$1.class`
- `lab/u13/out/models/NodeList.class`
- `lab/u13/out/models/RemovalCause.class`
- `lab/u13/out/models/RemovalEvent.class`
- `lab/u13/out/models/StoreWrite.class`
- `lab/u13/out/repository/MapStore.class`
- `lab/u13/out/repository/Store.class`
- `lab/u13/out/services/Cache.class`
- `lab/u13/out/services/CacheBuilder.class`
- `lab/u13/out/services/CacheManager.class`
- `lab/u13/out/services/CommandLoop.class`
- `lab/u13/out/services/LeveledCache.class`
- `lab/u13/out/strategies/ClockPolicy$1.class`
- `lab/u13/out/strategies/ClockPolicy.class`
- `lab/u13/out/strategies/EvictionPolicy.class`
- `lab/u13/out/strategies/ExpireAfterAccess.class`
- `lab/u13/out/strategies/ExpireAfterWrite.class`
- `lab/u13/out/strategies/ExpiryPolicy.class`
- `lab/u13/out/strategies/FifoPolicy.class`
- `lab/u13/out/strategies/LeastImpactPolicy.class`
- `lab/u13/out/strategies/LfuPolicy$1.class`
- `lab/u13/out/strategies/LfuPolicy.class`
- `lab/u13/out/strategies/Loader.class`
- `lab/u13/out/strategies/LruPolicy.class`
- `lab/u13/out/strategies/ParentGuardPolicy.class`
- `lab/u13/out/strategies/PinningPolicy.class`
- `lab/u13/out/strategies/Policies.class`
- `lab/u13/out/strategies/PolicyWrapper.class`
- `lab/u13/out/strategies/RemovalListener.class`
- `lab/u13/out/strategies/TinyLfuPolicy.class`
- `lab/u13/out/strategies/Weigher.class`
- `lab/u13/out/strategies/WriteBehind.class`
- `lab/u13/out/strategies/WritePolicy.class`
- `lab/u13/out/strategies/WriteThrough.class`
- `lab/u13/run-all.sh`
- `lab/u13/runs/absorb-before.txt`
- `lab/u13/runs/absorb-reference.txt`
- `lab/u13/runs/allon.txt`
- `lab/u13/runs/assembly.txt`
- `lab/u13/runs/cost.txt`
- `lab/u13/runs/grade-before.txt`
- `lab/u13/runs/grade-reference.txt`
- `lab/u13/runs/main.txt`
- `lab/u13/runs/oracle.txt`
- `lab/u13/runs/order.txt`
- `lab/u13/runs/s1.txt`
- `lab/u13/runs/s2-is-the-stage.txt`
- `lab/u13/runs/s2.txt`
- `lab/u13/runs/s3.txt`
- `lab/u13/runs/s4.txt`
- `lab/u13/runs/s5.txt`
- `lab/u13/runs/s6.txt`
- `lab/u13/runs/tower.txt`
- `lab/u13/runs/trace.json`
- `lab/u13/runs/trace.txt`
- `lab/u13/steps/s1/Cache.java`
- `lab/u13/steps/s1/CacheBuilder.java`
- `lab/u13/steps/s1/Run.java`
- `lab/u13/steps/s2/Cache.java`
- `lab/u13/steps/s2/CacheBuilder.java`
- `lab/u13/steps/s2/Run.java`
- `lab/u13/steps/s3/Run.java`
- `lab/u13/steps/s4/Run.java`
- `lab/u13/steps/s5/IfChainLoop.java`
- `lab/u13/steps/s5/Run.java`
- `lab/u13/steps/s6/Run.java`
- `lab/u13/wrong/CheckThenPutManager.java`
