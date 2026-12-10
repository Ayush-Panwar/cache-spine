# stage-15-undo — what changed since stage-14-transact

Recorded by `node ../record-diff.js` at 2026-10-03T10:33:54Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `AssemblyMain.java` | same | unchanged |
| `BytesMain.java` | same | unchanged |
| `DepEvictMain.java` | same | unchanged |
| `DependMain.java` | same | unchanged |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LevelsMain.java` | same | unchanged |
| `LoadingMain.java` | same | unchanged |
| `Main.java` | changed | +4 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `TransactMain.java` | same | unchanged |
| `UndoMain.java` | new | 104 lines, all new |
| `WrappersMain.java` | same | unchanged |
| `models/Audit.java` | same | unchanged |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/Command.java` | new | 8 lines, all new |
| `models/ConflictException.java` | same | unchanged |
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
| `models/Write.java` | changed | +9 added, ~0 changed, -0 removed |
| `models/WriteLayer.java` | same | unchanged |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | changed | +4 added, ~1 changed, -0 removed |
| `services/CacheBuilder.java` | same | unchanged |
| `services/CacheManager.java` | same | unchanged |
| `services/CommandLoop.java` | changed | +2 added, ~0 changed, -0 removed |
| `services/History.java` | new | 37 lines, all new |
| `services/LeveledCache.java` | same | unchanged |
| `services/Session.java` | changed | +23 added, ~1 changed, -0 removed |
| `services/WriteCommand.java` | new | 30 lines, all new |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/CommitAll.java` | same | unchanged |
| `strategies/CommitRule.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LeastImpactPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/MergeIntoParent.java` | same | unchanged |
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
- `lab/entries/TransactMain.txt`
- `lab/entries/UndoMain.txt`
- `lab/entries/WrappersMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u22-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u22/drill/Absorb.java`
- `lab/u22/drill/Grade.java`
- `lab/u22/drill/absorb.sh`
- `lab/u22/drill/grade.sh`
- `lab/u22/drill/reference/services/Cache.java`
- `lab/u22/drivers/Interactions.java`
- `lab/u22/drivers/Trace.java`
- `lab/u22/drivers/WrongRun.java`
- `lab/u22/make-copies.js`
- `lab/u22/make-reference.js`
- `lab/u22/out/AssemblyMain.class`
- `lab/u22/out/BytesMain.class`
- `lab/u22/out/DepEvictMain.class`
- `lab/u22/out/DependMain.class`
- `lab/u22/out/ExitsMain.class`
- `lab/u22/out/ExpiryMain.class`
- `lab/u22/out/LevelsMain.class`
- `lab/u22/out/LoadingMain.class`
- `lab/u22/out/Main.class`
- `lab/u22/out/RulesMain.class`
- `lab/u22/out/StoreMain$1.class`
- `lab/u22/out/StoreMain.class`
- `lab/u22/out/ThreadsMain$Body.class`
- `lab/u22/out/ThreadsMain.class`
- `lab/u22/out/TransactMain.class`
- `lab/u22/out/UndoMain.class`
- `lab/u22/out/WrappersMain.class`
- `lab/u22/out/lab/oracle/Invariants.class`
- `lab/u22/out/lab/oracle/RandomOps$1.class`
- `lab/u22/out/lab/oracle/RandomOps$Body.class`
- `lab/u22/out/lab/oracle/RandomOps$Client.class`
- `lab/u22/out/lab/oracle/RandomOps$Committed.class`
- `lab/u22/out/lab/oracle/RandomOps.class`
- `lab/u22/out/lab/u22/drivers/Interactions.class`
- `lab/u22/out/lab/u22/drivers/Trace.class`
- `lab/u22/out/lab/u22/drivers/WrongRun.class`
- `lab/u22/out/lab/u22/steps/Show.class`
- `lab/u22/out/lab/u22/steps/s1/Cache.class`
- `lab/u22/out/lab/u22/steps/s1/CacheBuilder.class`
- `lab/u22/out/lab/u22/steps/s1/CommandLoop.class`
- `lab/u22/out/lab/u22/steps/s1/Run.class`
- `lab/u22/out/lab/u22/steps/s1/Session.class`
- `lab/u22/out/lab/u22/steps/s1/Write.class`
- `lab/u22/out/lab/u22/steps/s2/Run.class`
- `lab/u22/out/lab/u22/steps/s2/Session.class`
- `lab/u22/out/lab/u22/steps/s3/Run.class`
- `lab/u22/out/lab/u22/steps/s3/Session.class`
- `lab/u22/out/lab/u22/steps/s4/Run.class`
- `lab/u22/out/lab/u22/steps/s4/Session.class`
- `lab/u22/out/lab/u22/steps/s5/Run.class`
- `lab/u22/out/lab/u22/steps/s5/Session.class`
- `lab/u22/out/lab/u22/steps/s5/WriteCommand.class`
- `lab/u22/out/lab/u22/steps/s6/Run.class`
- `lab/u22/out/lab/u22/steps/s6/Session.class`
- `lab/u22/out/lab/u22/steps/s7/Run.class`
- `lab/u22/out/lab/u22/wrong/InverseSession$DeleteStep.class`
- `lab/u22/out/lab/u22/wrong/InverseSession$SetStep.class`
- `lab/u22/out/lab/u22/wrong/InverseSession$Step.class`
- `lab/u22/out/lab/u22/wrong/InverseSession.class`
- `lab/u22/out/models/Audit.class`
- `lab/u22/out/models/CacheStats.class`
- `lab/u22/out/models/Clock.class`
- `lab/u22/out/models/Command.class`
- `lab/u22/out/models/ConflictException.class`
- `lab/u22/out/models/DependencyGraph.class`
- `lab/u22/out/models/ExpiryHeap$Due.class`
- `lab/u22/out/models/ExpiryHeap.class`
- `lab/u22/out/models/FrequencySketch.class`
- `lab/u22/out/models/LevelSpec.class`
- `lab/u22/out/models/LevelStats.class`
- `lab/u22/out/models/Load.class`
- `lab/u22/out/models/ManualClock.class`
- `lab/u22/out/models/Node.class`
- `lab/u22/out/models/NodeList$1.class`
- `lab/u22/out/models/NodeList.class`
- `lab/u22/out/models/RemovalCause.class`
- `lab/u22/out/models/RemovalEvent.class`
- `lab/u22/out/models/StoreWrite.class`
- `lab/u22/out/models/Write.class`
- `lab/u22/out/models/WriteLayer.class`
- `lab/u22/out/repository/MapStore.class`
- `lab/u22/out/repository/Store.class`
- `lab/u22/out/services/Cache.class`
- `lab/u22/out/services/CacheBuilder.class`
- `lab/u22/out/services/CacheManager.class`
- `lab/u22/out/services/CommandLoop.class`
- `lab/u22/out/services/History.class`
- `lab/u22/out/services/LeveledCache.class`
- `lab/u22/out/services/Session.class`
- `lab/u22/out/services/WriteCommand.class`
- `lab/u22/out/strategies/ClockPolicy$1.class`
- `lab/u22/out/strategies/ClockPolicy.class`
- `lab/u22/out/strategies/CommitAll.class`
- `lab/u22/out/strategies/CommitRule.class`
- `lab/u22/out/strategies/EvictionPolicy.class`
- `lab/u22/out/strategies/ExpireAfterAccess.class`
- `lab/u22/out/strategies/ExpireAfterWrite.class`
- `lab/u22/out/strategies/ExpiryPolicy.class`
- `lab/u22/out/strategies/FifoPolicy.class`
- `lab/u22/out/strategies/LeastImpactPolicy.class`
- `lab/u22/out/strategies/LfuPolicy$1.class`
- `lab/u22/out/strategies/LfuPolicy.class`
- `lab/u22/out/strategies/Loader.class`
- `lab/u22/out/strategies/LruPolicy.class`
- `lab/u22/out/strategies/MergeIntoParent.class`
- `lab/u22/out/strategies/ParentGuardPolicy.class`
- `lab/u22/out/strategies/PinningPolicy.class`
- `lab/u22/out/strategies/Policies.class`
- `lab/u22/out/strategies/PolicyWrapper.class`
- `lab/u22/out/strategies/RemovalListener.class`
- `lab/u22/out/strategies/TinyLfuPolicy.class`
- `lab/u22/out/strategies/Weigher.class`
- `lab/u22/out/strategies/WriteBehind.class`
- `lab/u22/out/strategies/WritePolicy.class`
- `lab/u22/out/strategies/WriteThrough.class`
- `lab/u22/run-all.sh`
- `lab/u22/runs/absorb-before.txt`
- `lab/u22/runs/absorb-reference.txt`
- `lab/u22/runs/grade-before.txt`
- `lab/u22/runs/grade-reference.txt`
- `lab/u22/runs/main.txt`
- `lab/u22/runs/oracle.txt`
- `lab/u22/runs/s1.txt`
- `lab/u22/runs/s2.txt`
- `lab/u22/runs/s3.txt`
- `lab/u22/runs/s4.txt`
- `lab/u22/runs/s5.txt`
- `lab/u22/runs/s6.txt`
- `lab/u22/runs/s7.txt`
- `lab/u22/runs/steps-are-the-stage.txt`
- `lab/u22/runs/tower.txt`
- `lab/u22/runs/trace.json`
- `lab/u22/runs/trace.txt`
- `lab/u22/runs/undo.txt`
- `lab/u22/runs/wrong.txt`
- `lab/u22/runs/x-evicted.txt`
- `lab/u22/runs/x-exits.txt`
- `lab/u22/runs/x-expiry.txt`
- `lab/u22/runs/x-other.txt`
- `lab/u22/runs/x-threads.txt`
- `lab/u22/runs/x-transact.txt`
- `lab/u22/steps/Show.java`
- `lab/u22/steps/s1/Cache.java`
- `lab/u22/steps/s1/CacheBuilder.java`
- `lab/u22/steps/s1/CommandLoop.java`
- `lab/u22/steps/s1/Run.java`
- `lab/u22/steps/s1/Session.java`
- `lab/u22/steps/s1/Write.java`
- `lab/u22/steps/s2/Run.java`
- `lab/u22/steps/s2/Session.java`
- `lab/u22/steps/s3/Run.java`
- `lab/u22/steps/s3/Session.java`
- `lab/u22/steps/s4/Run.java`
- `lab/u22/steps/s4/Session.java`
- `lab/u22/steps/s5/Run.java`
- `lab/u22/steps/s5/Session.java`
- `lab/u22/steps/s5/WriteCommand.java`
- `lab/u22/steps/s6/Run.java`
- `lab/u22/steps/s6/Session.java`
- `lab/u22/steps/s7/Run.java`
- `lab/u22/wrong/InverseSession.java`
