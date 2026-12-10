# stage-10-depevict — what changed since stage-09-depend

Recorded by `node ../record-diff.js` at 2026-10-03T08:50:23Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `BytesMain.java` | same | unchanged |
| `DepEvictMain.java` | new | 93 lines, all new |
| `DependMain.java` | same | unchanged |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LoadingMain.java` | same | unchanged |
| `Main.java` | changed | +3 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `models/Audit.java` | same | unchanged |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/DependencyGraph.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | same | unchanged |
| `models/StoreWrite.java` | same | unchanged |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | changed | +37 added, ~4 changed, -0 removed |
| `services/CacheBuilder.java` | changed | +28 added, ~0 changed, -0 removed |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | changed | +7 added, ~0 changed, -0 removed |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LeastImpactPolicy.java` | new | 34 lines, all new |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/ParentGuardPolicy.java` | new | 22 lines, all new |
| `strategies/Policies.java` | same | unchanged |
| `strategies/PolicyWrapper.java` | new | 37 lines, all new |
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
- `lab/entries/DepEvictMain.txt`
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
- `lab/entries/u10-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u10/drill/Absorb.java`
- `lab/u10/drill/Grade.java`
- `lab/u10/drill/absorb.sh`
- `lab/u10/drill/grade.sh`
- `lab/u10/drill/reference/models/Node.java`
- `lab/u10/drill/reference/services/Cache.java`
- `lab/u10/drill/reference/strategies/PinningPolicy.java`
- `lab/u10/drivers/Cost.java`
- `lab/u10/drivers/Interactions.java`
- `lab/u10/drivers/Trace.java`
- `lab/u10/drivers/WrongRun.java`
- `lab/u10/out/BytesMain.class`
- `lab/u10/out/DepEvictMain.class`
- `lab/u10/out/DependMain.class`
- `lab/u10/out/ExitsMain.class`
- `lab/u10/out/ExpiryMain.class`
- `lab/u10/out/LoadingMain.class`
- `lab/u10/out/Main.class`
- `lab/u10/out/RulesMain.class`
- `lab/u10/out/StoreMain$1.class`
- `lab/u10/out/StoreMain.class`
- `lab/u10/out/ThreadsMain$Body.class`
- `lab/u10/out/ThreadsMain.class`
- `lab/u10/out/lab/oracle/Invariants.class`
- `lab/u10/out/lab/oracle/RandomOps$1.class`
- `lab/u10/out/lab/oracle/RandomOps$Body.class`
- `lab/u10/out/lab/oracle/RandomOps.class`
- `lab/u10/out/lab/u10/drivers/Cost.class`
- `lab/u10/out/lab/u10/drivers/Interactions.class`
- `lab/u10/out/lab/u10/drivers/Trace.class`
- `lab/u10/out/lab/u10/drivers/WrongRun.class`
- `lab/u10/out/lab/u10/steps/Keeps.class`
- `lab/u10/out/lab/u10/steps/Out.class`
- `lab/u10/out/lab/u10/steps/s1/Cache.class`
- `lab/u10/out/lab/u10/steps/s1/CacheBuilder.class`
- `lab/u10/out/lab/u10/steps/s1/Run.class`
- `lab/u10/out/lab/u10/steps/s2/Cache.class`
- `lab/u10/out/lab/u10/steps/s2/CacheBuilder.class`
- `lab/u10/out/lab/u10/steps/s2/ParentGuard.class`
- `lab/u10/out/lab/u10/steps/s2/Run.class`
- `lab/u10/out/lab/u10/steps/s3/Cache.class`
- `lab/u10/out/lab/u10/steps/s3/CacheBuilder.class`
- `lab/u10/out/lab/u10/steps/s3/Run.class`
- `lab/u10/out/lab/u10/steps/s4/Cache.class`
- `lab/u10/out/lab/u10/steps/s4/CacheBuilder.class`
- `lab/u10/out/lab/u10/steps/s4/LeastImpactPolicy.class`
- `lab/u10/out/lab/u10/steps/s4/Run.class`
- `lab/u10/out/lab/u10/steps/s5/Cache.class`
- `lab/u10/out/lab/u10/steps/s5/CacheBuilder.class`
- `lab/u10/out/lab/u10/steps/s5/Run.class`
- `lab/u10/out/lab/u10/steps/s6/Cache.class`
- `lab/u10/out/lab/u10/steps/s6/CacheBuilder.class`
- `lab/u10/out/lab/u10/steps/s6/Run.class`
- `lab/u10/out/lab/u10/wrong/HidesParents.class`
- `lab/u10/out/models/Audit.class`
- `lab/u10/out/models/CacheStats.class`
- `lab/u10/out/models/Clock.class`
- `lab/u10/out/models/DependencyGraph.class`
- `lab/u10/out/models/ExpiryHeap$Due.class`
- `lab/u10/out/models/ExpiryHeap.class`
- `lab/u10/out/models/Load.class`
- `lab/u10/out/models/ManualClock.class`
- `lab/u10/out/models/Node.class`
- `lab/u10/out/models/NodeList$1.class`
- `lab/u10/out/models/NodeList.class`
- `lab/u10/out/models/RemovalCause.class`
- `lab/u10/out/models/RemovalEvent.class`
- `lab/u10/out/models/StoreWrite.class`
- `lab/u10/out/repository/MapStore.class`
- `lab/u10/out/repository/Store.class`
- `lab/u10/out/services/Cache.class`
- `lab/u10/out/services/CacheBuilder.class`
- `lab/u10/out/strategies/ClockPolicy$1.class`
- `lab/u10/out/strategies/ClockPolicy.class`
- `lab/u10/out/strategies/EvictionPolicy.class`
- `lab/u10/out/strategies/ExpireAfterAccess.class`
- `lab/u10/out/strategies/ExpireAfterWrite.class`
- `lab/u10/out/strategies/ExpiryPolicy.class`
- `lab/u10/out/strategies/FifoPolicy.class`
- `lab/u10/out/strategies/LeastImpactPolicy.class`
- `lab/u10/out/strategies/LfuPolicy$1.class`
- `lab/u10/out/strategies/LfuPolicy.class`
- `lab/u10/out/strategies/Loader.class`
- `lab/u10/out/strategies/LruPolicy.class`
- `lab/u10/out/strategies/ParentGuardPolicy.class`
- `lab/u10/out/strategies/Policies.class`
- `lab/u10/out/strategies/PolicyWrapper.class`
- `lab/u10/out/strategies/RemovalListener.class`
- `lab/u10/out/strategies/Weigher.class`
- `lab/u10/out/strategies/WriteBehind.class`
- `lab/u10/out/strategies/WritePolicy.class`
- `lab/u10/out/strategies/WriteThrough.class`
- `lab/u10/run-all.sh`
- `lab/u10/runs/absorb-before.txt`
- `lab/u10/runs/absorb-reference.txt`
- `lab/u10/runs/cost.txt`
- `lab/u10/runs/depevict.txt`
- `lab/u10/runs/grade-reference.txt`
- `lab/u10/runs/interactions.txt`
- `lab/u10/runs/main.txt`
- `lab/u10/runs/oracle.txt`
- `lab/u10/runs/s1.txt`
- `lab/u10/runs/s2.txt`
- `lab/u10/runs/s3.txt`
- `lab/u10/runs/s4.txt`
- `lab/u10/runs/s5.txt`
- `lab/u10/runs/s6-is-the-stage.txt`
- `lab/u10/runs/s6.txt`
- `lab/u10/runs/trace-cascade.json`
- `lab/u10/runs/trace-least.json`
- `lab/u10/runs/trace-skip.json`
- `lab/u10/runs/trace.txt`
- `lab/u10/runs/wrong.txt`
- `lab/u10/steps/Keeps.java`
- `lab/u10/steps/Out.java`
- `lab/u10/steps/s1/Cache.java`
- `lab/u10/steps/s1/CacheBuilder.java`
- `lab/u10/steps/s1/Run.java`
- `lab/u10/steps/s2/Cache.java`
- `lab/u10/steps/s2/CacheBuilder.java`
- `lab/u10/steps/s2/ParentGuard.java`
- `lab/u10/steps/s2/Run.java`
- `lab/u10/steps/s3/Cache.java`
- `lab/u10/steps/s3/CacheBuilder.java`
- `lab/u10/steps/s3/Run.java`
- `lab/u10/steps/s4/Cache.java`
- `lab/u10/steps/s4/CacheBuilder.java`
- `lab/u10/steps/s4/LeastImpactPolicy.java`
- `lab/u10/steps/s4/Run.java`
- `lab/u10/steps/s5/Cache.java`
- `lab/u10/steps/s5/CacheBuilder.java`
- `lab/u10/steps/s5/Run.java`
- `lab/u10/steps/s6/Cache.java`
- `lab/u10/steps/s6/CacheBuilder.java`
- `lab/u10/steps/s6/Run.java`
- `lab/u10/wrong/HidesParents.java`
