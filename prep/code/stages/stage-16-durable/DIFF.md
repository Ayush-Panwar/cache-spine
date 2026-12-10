# stage-16-durable — what changed since stage-15-undo

Recorded by `node ../record-diff.js` at 2026-10-03T10:36:29Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `AssemblyMain.java` | same | unchanged |
| `BytesMain.java` | same | unchanged |
| `DepEvictMain.java` | same | unchanged |
| `DependMain.java` | same | unchanged |
| `DurableMain.java` | new | 133 lines, all new |
| `ExitsMain.java` | same | unchanged |
| `ExpiryMain.java` | same | unchanged |
| `LevelsMain.java` | same | unchanged |
| `LoadingMain.java` | same | unchanged |
| `Main.java` | changed | +2 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `TransactMain.java` | same | unchanged |
| `UndoMain.java` | same | unchanged |
| `WrappersMain.java` | same | unchanged |
| `models/Audit.java` | same | unchanged |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/Command.java` | same | unchanged |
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
| `models/Write.java` | same | unchanged |
| `models/WriteLayer.java` | same | unchanged |
| `repository/Codec.java` | new | 18 lines, all new |
| `repository/Journal.java` | new | 234 lines, all new |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | changed | +99 added, ~4 changed, -17 removed |
| `services/CacheBuilder.java` | changed | +16 added, ~0 changed, -0 removed |
| `services/CacheManager.java` | same | unchanged |
| `services/CommandLoop.java` | changed | +1 added, ~0 changed, -0 removed |
| `services/History.java` | same | unchanged |
| `services/LeveledCache.java` | same | unchanged |
| `services/Session.java` | same | unchanged |
| `services/WriteCommand.java` | same | unchanged |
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
- `lab/entries/DurableMain.txt`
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
- `lab/entries/u23-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u23/drill/Absorb.java`
- `lab/u23/drill/Grade.java`
- `lab/u23/drill/absorb.sh`
- `lab/u23/drill/grade.sh`
- `lab/u23/drill/reference/repository/Journal.java`
- `lab/u23/drill/reference/services/Cache.java`
- `lab/u23/drivers/Interactions.java`
- `lab/u23/drivers/Trace.java`
- `lab/u23/drivers/WrongRun.java`
- `lab/u23/make-copies.js`
- `lab/u23/make-reference.js`
- `lab/u23/out/AssemblyMain.class`
- `lab/u23/out/BytesMain.class`
- `lab/u23/out/DepEvictMain.class`
- `lab/u23/out/DependMain.class`
- `lab/u23/out/DurableMain.class`
- `lab/u23/out/ExitsMain.class`
- `lab/u23/out/ExpiryMain.class`
- `lab/u23/out/LevelsMain.class`
- `lab/u23/out/LoadingMain.class`
- `lab/u23/out/Main.class`
- `lab/u23/out/RulesMain.class`
- `lab/u23/out/StoreMain$1.class`
- `lab/u23/out/StoreMain.class`
- `lab/u23/out/ThreadsMain$Body.class`
- `lab/u23/out/ThreadsMain.class`
- `lab/u23/out/TransactMain.class`
- `lab/u23/out/UndoMain.class`
- `lab/u23/out/WrappersMain.class`
- `lab/u23/out/lab/oracle/Invariants.class`
- `lab/u23/out/lab/oracle/RandomOps$1.class`
- `lab/u23/out/lab/oracle/RandomOps$Body.class`
- `lab/u23/out/lab/oracle/RandomOps$Client.class`
- `lab/u23/out/lab/oracle/RandomOps$Committed.class`
- `lab/u23/out/lab/oracle/RandomOps.class`
- `lab/u23/out/lab/u23/drivers/Interactions$1.class`
- `lab/u23/out/lab/u23/drivers/Interactions$2.class`
- `lab/u23/out/lab/u23/drivers/Interactions.class`
- `lab/u23/out/lab/u23/drivers/Trace.class`
- `lab/u23/out/lab/u23/drivers/WrongRun$Dying.class`
- `lab/u23/out/lab/u23/drivers/WrongRun.class`
- `lab/u23/out/lab/u23/steps/Kv.class`
- `lab/u23/out/lab/u23/steps/Lab.class`
- `lab/u23/out/lab/u23/steps/s1/Cache.class`
- `lab/u23/out/lab/u23/steps/s1/CacheBuilder.class`
- `lab/u23/out/lab/u23/steps/s1/CacheManager.class`
- `lab/u23/out/lab/u23/steps/s1/CommandLoop.class`
- `lab/u23/out/lab/u23/steps/s1/History.class`
- `lab/u23/out/lab/u23/steps/s1/LeveledCache.class`
- `lab/u23/out/lab/u23/steps/s1/Run.class`
- `lab/u23/out/lab/u23/steps/s1/Session.class`
- `lab/u23/out/lab/u23/steps/s1/WriteCommand.class`
- `lab/u23/out/lab/u23/steps/s2/Journal.class`
- `lab/u23/out/lab/u23/steps/s2/Run.class`
- `lab/u23/out/lab/u23/steps/s3/Journal.class`
- `lab/u23/out/lab/u23/steps/s3/Run.class`
- `lab/u23/out/lab/u23/steps/s4/Cache.class`
- `lab/u23/out/lab/u23/steps/s4/CacheBuilder.class`
- `lab/u23/out/lab/u23/steps/s4/CacheManager.class`
- `lab/u23/out/lab/u23/steps/s4/CommandLoop.class`
- `lab/u23/out/lab/u23/steps/s4/History.class`
- `lab/u23/out/lab/u23/steps/s4/LeveledCache.class`
- `lab/u23/out/lab/u23/steps/s4/Open$1.class`
- `lab/u23/out/lab/u23/steps/s4/Open.class`
- `lab/u23/out/lab/u23/steps/s4/Run.class`
- `lab/u23/out/lab/u23/steps/s4/Session.class`
- `lab/u23/out/lab/u23/steps/s4/WriteCommand.class`
- `lab/u23/out/lab/u23/steps/s5/Cache.class`
- `lab/u23/out/lab/u23/steps/s5/CacheBuilder.class`
- `lab/u23/out/lab/u23/steps/s5/CacheManager.class`
- `lab/u23/out/lab/u23/steps/s5/CommandLoop.class`
- `lab/u23/out/lab/u23/steps/s5/History.class`
- `lab/u23/out/lab/u23/steps/s5/Journal.class`
- `lab/u23/out/lab/u23/steps/s5/LeveledCache.class`
- `lab/u23/out/lab/u23/steps/s5/Open$1.class`
- `lab/u23/out/lab/u23/steps/s5/Open.class`
- `lab/u23/out/lab/u23/steps/s5/Run.class`
- `lab/u23/out/lab/u23/steps/s5/Session.class`
- `lab/u23/out/lab/u23/steps/s5/WriteCommand.class`
- `lab/u23/out/lab/u23/steps/s6/Cache.class`
- `lab/u23/out/lab/u23/steps/s6/CacheBuilder.class`
- `lab/u23/out/lab/u23/steps/s6/CacheManager.class`
- `lab/u23/out/lab/u23/steps/s6/CommandLoop.class`
- `lab/u23/out/lab/u23/steps/s6/History.class`
- `lab/u23/out/lab/u23/steps/s6/Journal.class`
- `lab/u23/out/lab/u23/steps/s6/LeveledCache.class`
- `lab/u23/out/lab/u23/steps/s6/Open$1.class`
- `lab/u23/out/lab/u23/steps/s6/Open.class`
- `lab/u23/out/lab/u23/steps/s6/Run.class`
- `lab/u23/out/lab/u23/steps/s6/Session.class`
- `lab/u23/out/lab/u23/steps/s6/WriteCommand.class`
- `lab/u23/out/lab/u23/steps/s7/Cache.class`
- `lab/u23/out/lab/u23/steps/s7/CacheBuilder.class`
- `lab/u23/out/lab/u23/steps/s7/CacheManager.class`
- `lab/u23/out/lab/u23/steps/s7/CommandLoop.class`
- `lab/u23/out/lab/u23/steps/s7/History.class`
- `lab/u23/out/lab/u23/steps/s7/Journal.class`
- `lab/u23/out/lab/u23/steps/s7/LeveledCache.class`
- `lab/u23/out/lab/u23/steps/s7/Open$1.class`
- `lab/u23/out/lab/u23/steps/s7/Open.class`
- `lab/u23/out/lab/u23/steps/s7/Run.class`
- `lab/u23/out/lab/u23/steps/s7/Session.class`
- `lab/u23/out/lab/u23/steps/s7/WriteCommand.class`
- `lab/u23/out/lab/u23/steps/s8/Open$1.class`
- `lab/u23/out/lab/u23/steps/s8/Open.class`
- `lab/u23/out/lab/u23/steps/s8/Run.class`
- `lab/u23/out/lab/u23/wrong/InPlaceJournal.class`
- `lab/u23/out/models/Audit.class`
- `lab/u23/out/models/CacheStats.class`
- `lab/u23/out/models/Clock.class`
- `lab/u23/out/models/Command.class`
- `lab/u23/out/models/ConflictException.class`
- `lab/u23/out/models/DependencyGraph.class`
- `lab/u23/out/models/ExpiryHeap$Due.class`
- `lab/u23/out/models/ExpiryHeap.class`
- `lab/u23/out/models/FrequencySketch.class`
- `lab/u23/out/models/LevelSpec.class`
- `lab/u23/out/models/LevelStats.class`
- `lab/u23/out/models/Load.class`
- `lab/u23/out/models/ManualClock.class`
- `lab/u23/out/models/Node.class`
- `lab/u23/out/models/NodeList$1.class`
- `lab/u23/out/models/NodeList.class`
- `lab/u23/out/models/RemovalCause.class`
- `lab/u23/out/models/RemovalEvent.class`
- `lab/u23/out/models/StoreWrite.class`
- `lab/u23/out/models/Write.class`
- `lab/u23/out/models/WriteLayer.class`
- `lab/u23/out/repository/Codec$1.class`
- `lab/u23/out/repository/Codec.class`
- `lab/u23/out/repository/Journal.class`
- `lab/u23/out/repository/MapStore.class`
- `lab/u23/out/repository/Store.class`
- `lab/u23/out/services/Cache.class`
- `lab/u23/out/services/CacheBuilder.class`
- `lab/u23/out/services/CacheManager.class`
- `lab/u23/out/services/CommandLoop.class`
- `lab/u23/out/services/History.class`
- `lab/u23/out/services/LeveledCache.class`
- `lab/u23/out/services/Session.class`
- `lab/u23/out/services/WriteCommand.class`
- `lab/u23/out/strategies/ClockPolicy$1.class`
- `lab/u23/out/strategies/ClockPolicy.class`
- `lab/u23/out/strategies/CommitAll.class`
- `lab/u23/out/strategies/CommitRule.class`
- `lab/u23/out/strategies/EvictionPolicy.class`
- `lab/u23/out/strategies/ExpireAfterAccess.class`
- `lab/u23/out/strategies/ExpireAfterWrite.class`
- `lab/u23/out/strategies/ExpiryPolicy.class`
- `lab/u23/out/strategies/FifoPolicy.class`
- `lab/u23/out/strategies/LeastImpactPolicy.class`
- `lab/u23/out/strategies/LfuPolicy$1.class`
- `lab/u23/out/strategies/LfuPolicy.class`
- `lab/u23/out/strategies/Loader.class`
- `lab/u23/out/strategies/LruPolicy.class`
- `lab/u23/out/strategies/MergeIntoParent.class`
- `lab/u23/out/strategies/ParentGuardPolicy.class`
- `lab/u23/out/strategies/PinningPolicy.class`
- `lab/u23/out/strategies/Policies.class`
- `lab/u23/out/strategies/PolicyWrapper.class`
- `lab/u23/out/strategies/RemovalListener.class`
- `lab/u23/out/strategies/TinyLfuPolicy.class`
- `lab/u23/out/strategies/Weigher.class`
- `lab/u23/out/strategies/WriteBehind.class`
- `lab/u23/out/strategies/WritePolicy.class`
- `lab/u23/out/strategies/WriteThrough.class`
- `lab/u23/run-all.sh`
- `lab/u23/runs/absorb-before.txt`
- `lab/u23/runs/absorb-reference.txt`
- `lab/u23/runs/durable.txt`
- `lab/u23/runs/grade-reference.txt`
- `lab/u23/runs/main.txt`
- `lab/u23/runs/oracle.txt`
- `lab/u23/runs/s1.txt`
- `lab/u23/runs/s2.txt`
- `lab/u23/runs/s3.txt`
- `lab/u23/runs/s4.txt`
- `lab/u23/runs/s5.txt`
- `lab/u23/runs/s6.txt`
- `lab/u23/runs/s7.txt`
- `lab/u23/runs/s8.txt`
- `lab/u23/runs/trace.json`
- `lab/u23/runs/trace.txt`
- `lab/u23/runs/wrong.txt`
- `lab/u23/runs/x-crash.txt`
- `lab/u23/runs/x-limit.txt`
- `lab/u23/runs/x-threads.txt`
- `lab/u23/runs/x-ttl.txt`
- `lab/u23/runs/x-twice.txt`
- `lab/u23/runs/x-txn.txt`
- `lab/u23/runs/x-undo.txt`
- `lab/u23/runs/x-visible.txt`
- `lab/u23/steps/Kv.java`
- `lab/u23/steps/Lab.java`
- `lab/u23/steps/s1/Cache.java`
- `lab/u23/steps/s1/CacheBuilder.java`
- `lab/u23/steps/s1/CacheManager.java`
- `lab/u23/steps/s1/CommandLoop.java`
- `lab/u23/steps/s1/History.java`
- `lab/u23/steps/s1/LeveledCache.java`
- `lab/u23/steps/s1/Run.java`
- `lab/u23/steps/s1/Session.java`
- `lab/u23/steps/s1/WriteCommand.java`
- `lab/u23/steps/s2/Journal.java`
- `lab/u23/steps/s2/Run.java`
- `lab/u23/steps/s3/Journal.java`
- `lab/u23/steps/s3/Run.java`
- `lab/u23/steps/s4/Cache.java`
- `lab/u23/steps/s4/CacheBuilder.java`
- `lab/u23/steps/s4/CacheManager.java`
- `lab/u23/steps/s4/CommandLoop.java`
- `lab/u23/steps/s4/History.java`
- `lab/u23/steps/s4/LeveledCache.java`
- `lab/u23/steps/s4/Open.java`
- `lab/u23/steps/s4/Run.java`
- `lab/u23/steps/s4/Session.java`
- `lab/u23/steps/s4/WriteCommand.java`
- `lab/u23/steps/s5/Cache.java`
- `lab/u23/steps/s5/CacheBuilder.java`
- `lab/u23/steps/s5/CacheManager.java`
- `lab/u23/steps/s5/CommandLoop.java`
- `lab/u23/steps/s5/History.java`
- `lab/u23/steps/s5/Journal.java`
- `lab/u23/steps/s5/LeveledCache.java`
- `lab/u23/steps/s5/Open.java`
- `lab/u23/steps/s5/Run.java`
- `lab/u23/steps/s5/Session.java`
- `lab/u23/steps/s5/WriteCommand.java`
- `lab/u23/steps/s6/Cache.java`
- `lab/u23/steps/s6/CacheBuilder.java`
- `lab/u23/steps/s6/CacheManager.java`
- `lab/u23/steps/s6/CommandLoop.java`
- `lab/u23/steps/s6/History.java`
- `lab/u23/steps/s6/Journal.java`
- `lab/u23/steps/s6/LeveledCache.java`
- `lab/u23/steps/s6/Open.java`
- `lab/u23/steps/s6/Run.java`
- `lab/u23/steps/s6/Session.java`
- `lab/u23/steps/s6/WriteCommand.java`
- `lab/u23/steps/s7/Cache.java`
- `lab/u23/steps/s7/CacheBuilder.java`
- `lab/u23/steps/s7/CacheManager.java`
- `lab/u23/steps/s7/CommandLoop.java`
- `lab/u23/steps/s7/History.java`
- `lab/u23/steps/s7/Journal.java`
- `lab/u23/steps/s7/LeveledCache.java`
- `lab/u23/steps/s7/Open.java`
- `lab/u23/steps/s7/Run.java`
- `lab/u23/steps/s7/Session.java`
- `lab/u23/steps/s7/WriteCommand.java`
- `lab/u23/steps/s8/Open.java`
- `lab/u23/steps/s8/Run.java`
- `lab/u23/wrong/InPlaceJournal.java`
