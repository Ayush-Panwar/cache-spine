# stage-14-transact — what changed since stage-13-assembly

Recorded by `node ../record-diff.js` at 2026-10-03T09:35:00Z. The unit page reads this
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
| `Main.java` | changed | +6 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `StoreMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `TransactMain.java` | new | 136 lines, all new |
| `WrappersMain.java` | same | unchanged |
| `models/Audit.java` | same | unchanged |
| `models/CacheStats.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/ConflictException.java` | new | 12 lines, all new |
| `models/DependencyGraph.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/FrequencySketch.java` | same | unchanged |
| `models/LevelSpec.java` | same | unchanged |
| `models/LevelStats.java` | same | unchanged |
| `models/Load.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | changed | +1 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | same | unchanged |
| `models/RemovalEvent.java` | same | unchanged |
| `models/StoreWrite.java` | same | unchanged |
| `models/Write.java` | new | 24 lines, all new |
| `models/WriteLayer.java` | new | 59 lines, all new |
| `repository/MapStore.java` | same | unchanged |
| `repository/Store.java` | same | unchanged |
| `services/Cache.java` | changed | +81 added, ~0 changed, -0 removed |
| `services/CacheBuilder.java` | same | unchanged |
| `services/CacheManager.java` | same | unchanged |
| `services/CommandLoop.java` | changed | +12 added, ~2 changed, -1 removed |
| `services/LeveledCache.java` | same | unchanged |
| `services/Session.java` | new | 134 lines, all new |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/CommitAll.java` | new | 19 lines, all new |
| `strategies/CommitRule.java` | new | 14 lines, all new |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LeastImpactPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/Loader.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/MergeIntoParent.java` | new | 17 lines, all new |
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
- `lab/entries/WrappersMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u21-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u21/drill/Absorb.java`
- `lab/u21/drill/Grade.java`
- `lab/u21/drill/absorb.sh`
- `lab/u21/drill/grade.sh`
- `lab/u21/drill/reference/services/Cache.java`
- `lab/u21/drivers/Interactions.java`
- `lab/u21/drivers/Trace.java`
- `lab/u21/drivers/WrongRun.java`
- `lab/u21/make-copies.js`
- `lab/u21/make-reference.js`
- `lab/u21/out/AssemblyMain.class`
- `lab/u21/out/BytesMain.class`
- `lab/u21/out/DepEvictMain.class`
- `lab/u21/out/DependMain.class`
- `lab/u21/out/ExitsMain.class`
- `lab/u21/out/ExpiryMain.class`
- `lab/u21/out/LevelsMain.class`
- `lab/u21/out/LoadingMain.class`
- `lab/u21/out/Main.class`
- `lab/u21/out/RulesMain.class`
- `lab/u21/out/StoreMain$1.class`
- `lab/u21/out/StoreMain.class`
- `lab/u21/out/ThreadsMain$Body.class`
- `lab/u21/out/ThreadsMain.class`
- `lab/u21/out/TransactMain.class`
- `lab/u21/out/WrappersMain.class`
- `lab/u21/out/lab/oracle/Invariants.class`
- `lab/u21/out/lab/oracle/RandomOps$1.class`
- `lab/u21/out/lab/oracle/RandomOps$Body.class`
- `lab/u21/out/lab/oracle/RandomOps$Client.class`
- `lab/u21/out/lab/oracle/RandomOps$Committed.class`
- `lab/u21/out/lab/oracle/RandomOps.class`
- `lab/u21/out/lab/u21/drivers/Interactions.class`
- `lab/u21/out/lab/u21/drivers/Trace.class`
- `lab/u21/out/lab/u21/drivers/WrongRun.class`
- `lab/u21/out/lab/u21/steps/Out.class`
- `lab/u21/out/lab/u21/steps/s1/Cache.class`
- `lab/u21/out/lab/u21/steps/s1/CacheBuilder.class`
- `lab/u21/out/lab/u21/steps/s1/CommandLoop.class`
- `lab/u21/out/lab/u21/steps/s1/Run.class`
- `lab/u21/out/lab/u21/steps/s2/Run.class`
- `lab/u21/out/lab/u21/steps/s2/Session.class`
- `lab/u21/out/lab/u21/steps/s2/Write.class`
- `lab/u21/out/lab/u21/steps/s2/WriteLayer.class`
- `lab/u21/out/lab/u21/steps/s3/Cache.class`
- `lab/u21/out/lab/u21/steps/s3/CacheBuilder.class`
- `lab/u21/out/lab/u21/steps/s3/Run.class`
- `lab/u21/out/lab/u21/steps/s3/Session.class`
- `lab/u21/out/lab/u21/steps/s4/Cache.class`
- `lab/u21/out/lab/u21/steps/s4/CacheBuilder.class`
- `lab/u21/out/lab/u21/steps/s4/Run.class`
- `lab/u21/out/lab/u21/steps/s4/Session.class`
- `lab/u21/out/lab/u21/steps/s4/WriteLayer.class`
- `lab/u21/out/lab/u21/steps/s5/Cache.class`
- `lab/u21/out/lab/u21/steps/s5/CacheBuilder.class`
- `lab/u21/out/lab/u21/steps/s5/Run.class`
- `lab/u21/out/lab/u21/steps/s5/Session.class`
- `lab/u21/out/lab/u21/steps/s5/WriteLayer.class`
- `lab/u21/out/lab/u21/steps/s6/Run.class`
- `lab/u21/out/lab/u21/steps/s6/Session.class`
- `lab/u21/out/lab/u21/steps/s7/Run.class`
- `lab/u21/out/lab/u21/steps/s8/Run.class`
- `lab/u21/out/lab/u21/wrong/UndoLogSession.class`
- `lab/u21/out/models/Audit.class`
- `lab/u21/out/models/CacheStats.class`
- `lab/u21/out/models/Clock.class`
- `lab/u21/out/models/ConflictException.class`
- `lab/u21/out/models/DependencyGraph.class`
- `lab/u21/out/models/ExpiryHeap$Due.class`
- `lab/u21/out/models/ExpiryHeap.class`
- `lab/u21/out/models/FrequencySketch.class`
- `lab/u21/out/models/LevelSpec.class`
- `lab/u21/out/models/LevelStats.class`
- `lab/u21/out/models/Load.class`
- `lab/u21/out/models/ManualClock.class`
- `lab/u21/out/models/Node.class`
- `lab/u21/out/models/NodeList$1.class`
- `lab/u21/out/models/NodeList.class`
- `lab/u21/out/models/RemovalCause.class`
- `lab/u21/out/models/RemovalEvent.class`
- `lab/u21/out/models/StoreWrite.class`
- `lab/u21/out/models/Write.class`
- `lab/u21/out/models/WriteLayer.class`
- `lab/u21/out/repository/MapStore.class`
- `lab/u21/out/repository/Store.class`
- `lab/u21/out/services/Cache.class`
- `lab/u21/out/services/CacheBuilder.class`
- `lab/u21/out/services/CacheManager.class`
- `lab/u21/out/services/CommandLoop.class`
- `lab/u21/out/services/LeveledCache.class`
- `lab/u21/out/services/Session.class`
- `lab/u21/out/strategies/ClockPolicy$1.class`
- `lab/u21/out/strategies/ClockPolicy.class`
- `lab/u21/out/strategies/CommitAll.class`
- `lab/u21/out/strategies/CommitRule.class`
- `lab/u21/out/strategies/EvictionPolicy.class`
- `lab/u21/out/strategies/ExpireAfterAccess.class`
- `lab/u21/out/strategies/ExpireAfterWrite.class`
- `lab/u21/out/strategies/ExpiryPolicy.class`
- `lab/u21/out/strategies/FifoPolicy.class`
- `lab/u21/out/strategies/LeastImpactPolicy.class`
- `lab/u21/out/strategies/LfuPolicy$1.class`
- `lab/u21/out/strategies/LfuPolicy.class`
- `lab/u21/out/strategies/Loader.class`
- `lab/u21/out/strategies/LruPolicy.class`
- `lab/u21/out/strategies/MergeIntoParent.class`
- `lab/u21/out/strategies/ParentGuardPolicy.class`
- `lab/u21/out/strategies/PinningPolicy.class`
- `lab/u21/out/strategies/Policies.class`
- `lab/u21/out/strategies/PolicyWrapper.class`
- `lab/u21/out/strategies/RemovalListener.class`
- `lab/u21/out/strategies/TinyLfuPolicy.class`
- `lab/u21/out/strategies/Weigher.class`
- `lab/u21/out/strategies/WriteBehind.class`
- `lab/u21/out/strategies/WritePolicy.class`
- `lab/u21/out/strategies/WriteThrough.class`
- `lab/u21/run-all.sh`
- `lab/u21/runs/absorb-before.txt`
- `lab/u21/runs/absorb-reference.txt`
- `lab/u21/runs/grade-reference.txt`
- `lab/u21/runs/main.txt`
- `lab/u21/runs/oracle.txt`
- `lab/u21/runs/s1.txt`
- `lab/u21/runs/s2.txt`
- `lab/u21/runs/s3.txt`
- `lab/u21/runs/s4.txt`
- `lab/u21/runs/s5.txt`
- `lab/u21/runs/s6.txt`
- `lab/u21/runs/s7.txt`
- `lab/u21/runs/s8.txt`
- `lab/u21/runs/trace-all.json`
- `lab/u21/runs/trace-merge.json`
- `lab/u21/runs/trace.txt`
- `lab/u21/runs/transact.txt`
- `lab/u21/runs/wrong.txt`
- `lab/u21/runs/x-bounded.txt`
- `lab/u21/runs/x-evicted.txt`
- `lab/u21/runs/x-exits.txt`
- `lab/u21/runs/x-expired.txt`
- `lab/u21/runs/x-expiry.txt`
- `lab/u21/runs/x-sweeper.txt`
- `lab/u21/runs/x-threads.txt`
- `lab/u21/steps/Out.java`
- `lab/u21/steps/s1/Cache.java`
- `lab/u21/steps/s1/CacheBuilder.java`
- `lab/u21/steps/s1/CommandLoop.java`
- `lab/u21/steps/s1/Run.java`
- `lab/u21/steps/s2/Run.java`
- `lab/u21/steps/s2/Session.java`
- `lab/u21/steps/s2/Write.java`
- `lab/u21/steps/s2/WriteLayer.java`
- `lab/u21/steps/s3/Cache.java`
- `lab/u21/steps/s3/CacheBuilder.java`
- `lab/u21/steps/s3/Run.java`
- `lab/u21/steps/s3/Session.java`
- `lab/u21/steps/s4/Cache.java`
- `lab/u21/steps/s4/CacheBuilder.java`
- `lab/u21/steps/s4/Run.java`
- `lab/u21/steps/s4/Session.java`
- `lab/u21/steps/s4/WriteLayer.java`
- `lab/u21/steps/s5/Cache.java`
- `lab/u21/steps/s5/CacheBuilder.java`
- `lab/u21/steps/s5/Run.java`
- `lab/u21/steps/s5/Session.java`
- `lab/u21/steps/s5/WriteLayer.java`
- `lab/u21/steps/s6/Run.java`
- `lab/u21/steps/s6/Session.java`
- `lab/u21/steps/s7/Run.java`
- `lab/u21/steps/s8/Run.java`
- `lab/u21/wrong/UndoLogSession.java`
