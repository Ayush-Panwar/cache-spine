# stage-12-wrappers — what changed since stage-11-levels

Recorded by `node ../record-diff.js` at 2026-10-03T09:29:46Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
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
| `WrappersMain.java` | new | 114 lines, all new |
| `models/Audit.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/DependencyGraph.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/FrequencySketch.java` | new | 50 lines, all new |
| `models/LevelSpec.java` | same | unchanged |
| `models/LevelStats.java` | same | unchanged |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | same | unchanged |
| `models/StoreWrite.java` | same | unchanged |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | changed | +38 added, ~0 changed, -0 removed |
| `services/CacheBuilder.java` | changed | +25 added, ~0 changed, -0 removed |
| `services/LeveledCache.java` | same | unchanged |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | changed | +9 added, ~0 changed, -0 removed |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LeastImpactPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/ParentGuardPolicy.java` | same | unchanged |
| `strategies/PinningPolicy.java` | new | 15 lines, all new |
| `strategies/Policies.java` | same | unchanged |
| `strategies/PolicyWrapper.java` | changed | +5 added, ~0 changed, -0 removed |
| `strategies/RemovalListener.java` | same | unchanged |
| `strategies/TinyLfuPolicy.java` | new | 41 lines, all new |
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
- `lab/entries/LevelsMain.txt`
- `lab/entries/LoadingMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/StoreMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/WrappersMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u12-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u12/drill/Absorb.java`
- `lab/u12/drill/Grade.java`
- `lab/u12/drill/absorb.sh`
- `lab/u12/drill/grade.sh`
- `lab/u12/drill/reference/strategies/PriorityPolicy.java`
- `lab/u12/drivers/Interactions.java`
- `lab/u12/drivers/Sketch.java`
- `lab/u12/drivers/Trace.java`
- `lab/u12/drivers/WrongRun.java`
- `lab/u12/out/BytesMain.class`
- `lab/u12/out/DepEvictMain.class`
- `lab/u12/out/DependMain.class`
- `lab/u12/out/ExitsMain.class`
- `lab/u12/out/ExpiryMain.class`
- `lab/u12/out/LevelsMain.class`
- `lab/u12/out/LoadingMain.class`
- `lab/u12/out/Main.class`
- `lab/u12/out/RulesMain.class`
- `lab/u12/out/StoreMain$1.class`
- `lab/u12/out/StoreMain.class`
- `lab/u12/out/ThreadsMain$Body.class`
- `lab/u12/out/ThreadsMain.class`
- `lab/u12/out/WrappersMain.class`
- `lab/u12/out/lab/oracle/Invariants.class`
- `lab/u12/out/lab/oracle/RandomOps$1.class`
- `lab/u12/out/lab/oracle/RandomOps$Body.class`
- `lab/u12/out/lab/oracle/RandomOps.class`
- `lab/u12/out/lab/u12/drivers/Interactions.class`
- `lab/u12/out/lab/u12/drivers/Sketch.class`
- `lab/u12/out/lab/u12/drivers/Trace.class`
- `lab/u12/out/lab/u12/drivers/WrongRun.class`
- `lab/u12/out/lab/u12/steps/Out.class`
- `lab/u12/out/lab/u12/steps/s1/Cache.class`
- `lab/u12/out/lab/u12/steps/s1/CacheBuilder.class`
- `lab/u12/out/lab/u12/steps/s1/Run.class`
- `lab/u12/out/lab/u12/steps/s2/Cache.class`
- `lab/u12/out/lab/u12/steps/s2/CacheBuilder.class`
- `lab/u12/out/lab/u12/steps/s2/Run.class`
- `lab/u12/out/lab/u12/steps/s3/Cache.class`
- `lab/u12/out/lab/u12/steps/s3/CacheBuilder.class`
- `lab/u12/out/lab/u12/steps/s3/Run.class`
- `lab/u12/out/lab/u12/steps/s4/Cache.class`
- `lab/u12/out/lab/u12/steps/s4/CacheBuilder.class`
- `lab/u12/out/lab/u12/steps/s4/ExactAdmission.class`
- `lab/u12/out/lab/u12/steps/s4/Run.class`
- `lab/u12/out/lab/u12/steps/s5/Cache.class`
- `lab/u12/out/lab/u12/steps/s5/CacheBuilder.class`
- `lab/u12/out/lab/u12/steps/s5/Run.class`
- `lab/u12/out/lab/u12/wrong/FirstVictimAdmission.class`
- `lab/u12/out/lab/u12/wrong/OwnVictimAdmission.class`
- `lab/u12/out/models/Audit.class`
- `lab/u12/out/models/CacheStats.class`
- `lab/u12/out/models/Clock.class`
- `lab/u12/out/models/DependencyGraph.class`
- `lab/u12/out/models/ExpiryHeap$Due.class`
- `lab/u12/out/models/ExpiryHeap.class`
- `lab/u12/out/models/FrequencySketch.class`
- `lab/u12/out/models/LevelSpec.class`
- `lab/u12/out/models/LevelStats.class`
- `lab/u12/out/models/Load.class`
- `lab/u12/out/models/ManualClock.class`
- `lab/u12/out/models/Node.class`
- `lab/u12/out/models/NodeList$1.class`
- `lab/u12/out/models/NodeList.class`
- `lab/u12/out/models/RemovalCause.class`
- `lab/u12/out/models/RemovalEvent.class`
- `lab/u12/out/models/StoreWrite.class`
- `lab/u12/out/repository/MapStore.class`
- `lab/u12/out/repository/Store.class`
- `lab/u12/out/services/Cache.class`
- `lab/u12/out/services/CacheBuilder.class`
- `lab/u12/out/services/LeveledCache.class`
- `lab/u12/out/strategies/ClockPolicy$1.class`
- `lab/u12/out/strategies/ClockPolicy.class`
- `lab/u12/out/strategies/EvictionPolicy.class`
- `lab/u12/out/strategies/ExpireAfterAccess.class`
- `lab/u12/out/strategies/ExpireAfterWrite.class`
- `lab/u12/out/strategies/ExpiryPolicy.class`
- `lab/u12/out/strategies/FifoPolicy.class`
- `lab/u12/out/strategies/LeastImpactPolicy.class`
- `lab/u12/out/strategies/LfuPolicy$1.class`
- `lab/u12/out/strategies/LfuPolicy.class`
- `lab/u12/out/strategies/Loader.class`
- `lab/u12/out/strategies/LruPolicy.class`
- `lab/u12/out/strategies/ParentGuardPolicy.class`
- `lab/u12/out/strategies/PinningPolicy.class`
- `lab/u12/out/strategies/Policies.class`
- `lab/u12/out/strategies/PolicyWrapper.class`
- `lab/u12/out/strategies/RemovalListener.class`
- `lab/u12/out/strategies/TinyLfuPolicy.class`
- `lab/u12/out/strategies/Weigher.class`
- `lab/u12/out/strategies/WriteBehind.class`
- `lab/u12/out/strategies/WritePolicy.class`
- `lab/u12/out/strategies/WriteThrough.class`
- `lab/u12/run-all.sh`
- `lab/u12/runs/absorb-before.txt`
- `lab/u12/runs/absorb-reference.txt`
- `lab/u12/runs/grade-reference.txt`
- `lab/u12/runs/interactions.txt`
- `lab/u12/runs/main.txt`
- `lab/u12/runs/oracle.txt`
- `lab/u12/runs/s1.txt`
- `lab/u12/runs/s2.txt`
- `lab/u12/runs/s3.txt`
- `lab/u12/runs/s4.txt`
- `lab/u12/runs/s5-is-the-stage.txt`
- `lab/u12/runs/s5.txt`
- `lab/u12/runs/sketch.txt`
- `lab/u12/runs/trace-pin-inside.json`
- `lab/u12/runs/trace-pin-outside.json`
- `lab/u12/runs/trace.txt`
- `lab/u12/runs/wrappers.txt`
- `lab/u12/runs/wrong.txt`
- `lab/u12/steps/Out.java`
- `lab/u12/steps/s1/Cache.java`
- `lab/u12/steps/s1/CacheBuilder.java`
- `lab/u12/steps/s1/Run.java`
- `lab/u12/steps/s2/Cache.java`
- `lab/u12/steps/s2/CacheBuilder.java`
- `lab/u12/steps/s2/Run.java`
- `lab/u12/steps/s3/Cache.java`
- `lab/u12/steps/s3/CacheBuilder.java`
- `lab/u12/steps/s3/Run.java`
- `lab/u12/steps/s4/Cache.java`
- `lab/u12/steps/s4/CacheBuilder.java`
- `lab/u12/steps/s4/ExactAdmission.java`
- `lab/u12/steps/s4/Run.java`
- `lab/u12/steps/s5/Cache.java`
- `lab/u12/steps/s5/CacheBuilder.java`
- `lab/u12/steps/s5/Run.java`
- `lab/u12/wrong/FirstVictimAdmission.java`
- `lab/u12/wrong/OwnVictimAdmission.java`
