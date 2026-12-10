# stage-11-levels — what changed since stage-10-depevict

Recorded by `node ../record-diff.js` at 2026-10-03T09:33:38Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `BytesMain.java` | same | unchanged |
| `DepEvictMain.java` | same | unchanged |
| `DependMain.java` | same | unchanged |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LevelsMain.java` | new | 106 lines, all new |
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
| `models/LevelSpec.java` | new | 19 lines, all new |
| `models/LevelStats.java` | new | 44 lines, all new |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | same | unchanged |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | changed | +14 added, ~0 changed, -0 removed |
| `models/StoreWrite.java` | same | unchanged |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | same | unchanged |
| `services/CacheBuilder.java` | same | unchanged |
| `services/LeveledCache.java` | new | 368 lines, all new |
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
| `strategies/Policies.java` | same | unchanged |
| `strategies/PolicyWrapper.java` | same | unchanged |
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
- `lab/entries/LevelsMain.txt`
- `lab/entries/LoadingMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/StoreMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u11-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u11/drill/Absorb.java`
- `lab/u11/drill/Grade.java`
- `lab/u11/drill/absorb.sh`
- `lab/u11/drill/grade.sh`
- `lab/u11/drill/make-reference.js`
- `lab/u11/drill/reference/services/LeveledCache.java`
- `lab/u11/drivers/Interactions.java`
- `lab/u11/drivers/Trace.java`
- `lab/u11/drivers/WrongRun.java`
- `lab/u11/out/BytesMain.class`
- `lab/u11/out/DepEvictMain.class`
- `lab/u11/out/DependMain.class`
- `lab/u11/out/ExitsMain.class`
- `lab/u11/out/ExpiryMain.class`
- `lab/u11/out/LevelsMain.class`
- `lab/u11/out/LoadingMain.class`
- `lab/u11/out/Main.class`
- `lab/u11/out/RulesMain.class`
- `lab/u11/out/StoreMain$1.class`
- `lab/u11/out/StoreMain.class`
- `lab/u11/out/ThreadsMain$Body.class`
- `lab/u11/out/ThreadsMain.class`
- `lab/u11/out/lab/oracle/Invariants.class`
- `lab/u11/out/lab/oracle/RandomOps$1.class`
- `lab/u11/out/lab/oracle/RandomOps$Body.class`
- `lab/u11/out/lab/oracle/RandomOps.class`
- `lab/u11/out/lab/u11/drivers/Interactions.class`
- `lab/u11/out/lab/u11/drivers/Trace.class`
- `lab/u11/out/lab/u11/drivers/WrongRun.class`
- `lab/u11/out/lab/u11/steps/GateClock.class`
- `lab/u11/out/lab/u11/steps/Out.class`
- `lab/u11/out/lab/u11/steps/s1/Run.class`
- `lab/u11/out/lab/u11/steps/s10/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s10/Run.class`
- `lab/u11/out/lab/u11/steps/s11/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s11/Run.class`
- `lab/u11/out/lab/u11/steps/s12/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s12/Run.class`
- `lab/u11/out/lab/u11/steps/s13/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s13/Run.class`
- `lab/u11/out/lab/u11/steps/s14/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s14/Run.class`
- `lab/u11/out/lab/u11/steps/s2/LevelSpec.class`
- `lab/u11/out/lab/u11/steps/s2/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s2/Run.class`
- `lab/u11/out/lab/u11/steps/s3/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s3/Run.class`
- `lab/u11/out/lab/u11/steps/s4/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s4/Run.class`
- `lab/u11/out/lab/u11/steps/s5/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s5/Run.class`
- `lab/u11/out/lab/u11/steps/s6/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s6/Run.class`
- `lab/u11/out/lab/u11/steps/s7/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s7/Run.class`
- `lab/u11/out/lab/u11/steps/s8/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s8/Run.class`
- `lab/u11/out/lab/u11/steps/s9/LeveledCache.class`
- `lab/u11/out/lab/u11/steps/s9/Run.class`
- `lab/u11/out/lab/u11/wrong/PairLockLevels.class`
- `lab/u11/out/models/Audit.class`
- `lab/u11/out/models/CacheStats.class`
- `lab/u11/out/models/Clock.class`
- `lab/u11/out/models/DependencyGraph.class`
- `lab/u11/out/models/ExpiryHeap$Due.class`
- `lab/u11/out/models/ExpiryHeap.class`
- `lab/u11/out/models/LevelSpec.class`
- `lab/u11/out/models/LevelStats.class`
- `lab/u11/out/models/Load.class`
- `lab/u11/out/models/ManualClock.class`
- `lab/u11/out/models/Node.class`
- `lab/u11/out/models/NodeList$1.class`
- `lab/u11/out/models/NodeList.class`
- `lab/u11/out/models/RemovalCause.class`
- `lab/u11/out/models/RemovalEvent.class`
- `lab/u11/out/models/StoreWrite.class`
- `lab/u11/out/repository/MapStore.class`
- `lab/u11/out/repository/Store.class`
- `lab/u11/out/services/Cache.class`
- `lab/u11/out/services/CacheBuilder.class`
- `lab/u11/out/services/LeveledCache.class`
- `lab/u11/out/strategies/ClockPolicy$1.class`
- `lab/u11/out/strategies/ClockPolicy.class`
- `lab/u11/out/strategies/EvictionPolicy.class`
- `lab/u11/out/strategies/ExpireAfterAccess.class`
- `lab/u11/out/strategies/ExpireAfterWrite.class`
- `lab/u11/out/strategies/ExpiryPolicy.class`
- `lab/u11/out/strategies/FifoPolicy.class`
- `lab/u11/out/strategies/LeastImpactPolicy.class`
- `lab/u11/out/strategies/LfuPolicy$1.class`
- `lab/u11/out/strategies/LfuPolicy.class`
- `lab/u11/out/strategies/Loader.class`
- `lab/u11/out/strategies/LruPolicy.class`
- `lab/u11/out/strategies/ParentGuardPolicy.class`
- `lab/u11/out/strategies/Policies.class`
- `lab/u11/out/strategies/PolicyWrapper.class`
- `lab/u11/out/strategies/RemovalListener.class`
- `lab/u11/out/strategies/Weigher.class`
- `lab/u11/out/strategies/WriteBehind.class`
- `lab/u11/out/strategies/WritePolicy.class`
- `lab/u11/out/strategies/WriteThrough.class`
- `lab/u11/run-all.sh`
- `lab/u11/runs/absorb-before.txt`
- `lab/u11/runs/absorb-reference.txt`
- `lab/u11/runs/grade-reference.txt`
- `lab/u11/runs/interactions.txt`
- `lab/u11/runs/levels.txt`
- `lab/u11/runs/main.txt`
- `lab/u11/runs/oracle.txt`
- `lab/u11/runs/s1.txt`
- `lab/u11/runs/s10.txt`
- `lab/u11/runs/s11.txt`
- `lab/u11/runs/s12.txt`
- `lab/u11/runs/s13.txt`
- `lab/u11/runs/s14-is-the-stage.txt`
- `lab/u11/runs/s14.txt`
- `lab/u11/runs/s2.txt`
- `lab/u11/runs/s3.txt`
- `lab/u11/runs/s4.txt`
- `lab/u11/runs/s5.txt`
- `lab/u11/runs/s6.txt`
- `lab/u11/runs/s7.txt`
- `lab/u11/runs/s8.txt`
- `lab/u11/runs/s9.txt`
- `lab/u11/runs/trace-levels.json`
- `lab/u11/runs/trace.txt`
- `lab/u11/runs/wrong.txt`
- `lab/u11/steps/GateClock.java`
- `lab/u11/steps/Out.java`
- `lab/u11/steps/s1/Run.java`
- `lab/u11/steps/s10/LeveledCache.java`
- `lab/u11/steps/s10/Run.java`
- `lab/u11/steps/s11/LeveledCache.java`
- `lab/u11/steps/s11/Run.java`
- `lab/u11/steps/s12/LeveledCache.java`
- `lab/u11/steps/s12/Run.java`
- `lab/u11/steps/s13/LeveledCache.java`
- `lab/u11/steps/s13/Run.java`
- `lab/u11/steps/s14/LeveledCache.java`
- `lab/u11/steps/s14/Run.java`
- `lab/u11/steps/s2/LevelSpec.java`
- `lab/u11/steps/s2/LeveledCache.java`
- `lab/u11/steps/s2/Run.java`
- `lab/u11/steps/s3/LeveledCache.java`
- `lab/u11/steps/s3/Run.java`
- `lab/u11/steps/s4/LeveledCache.java`
- `lab/u11/steps/s4/Run.java`
- `lab/u11/steps/s5/LeveledCache.java`
- `lab/u11/steps/s5/Run.java`
- `lab/u11/steps/s6/LeveledCache.java`
- `lab/u11/steps/s6/Run.java`
- `lab/u11/steps/s7/LeveledCache.java`
- `lab/u11/steps/s7/Run.java`
- `lab/u11/steps/s8/LeveledCache.java`
- `lab/u11/steps/s8/Run.java`
- `lab/u11/steps/s9/LeveledCache.java`
- `lab/u11/steps/s9/Run.java`
- `lab/u11/wrong/PairLockLevels.java`
