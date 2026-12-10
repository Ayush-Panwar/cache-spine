# stage-05-exits — what changed since stage-04-threads

Recorded by `node ../record-diff.js` at 2026-10-03T07:37:00Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `ExitsMain.java` | new | 80 lines, all new |
| `ExpiryMain.java` | same | unchanged |
| `Main.java` | changed | +6 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `ThreadsMain.java` | same | unchanged |
| `models/Audit.java` | changed | +3 added, ~0 changed, -0 removed |
| `models/CacheStats.java` | new | 54 lines, all new |
| `models/Clock.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | same | unchanged |
| `models/NodeList.java` | same | unchanged |
| `models/RemovalCause.java` | new | 11 lines, all new |
| `models/RemovalEvent.java` | new | 19 lines, all new |
| `services/Cache.java` | changed | +144 added, ~3 changed, -3 removed |
| `services/CacheBuilder.java` | changed | +7 added, ~0 changed, -0 removed |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | same | unchanged |
| `strategies/ExpireAfterWrite.java` | same | unchanged |
| `strategies/ExpiryPolicy.java` | same | unchanged |
| `strategies/FifoPolicy.java` | same | unchanged |
| `strategies/LfuPolicy.java` | same | unchanged |
| `strategies/LruPolicy.java` | same | unchanged |
| `strategies/Policies.java` | same | unchanged |
| `strategies/RemovalListener.java` | new | 11 lines, all new |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/ExitsMain.txt`
- `lab/entries/ExpiryMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u05-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u05/drill/Absorb.java`
- `lab/u05/drill/Grade.java`
- `lab/u05/drill/absorb.sh`
- `lab/u05/drill/grade.sh`
- `lab/u05/drill/reference/strategies/GhostKeys.java`
- `lab/u05/drivers/Trace.java`
- `lab/u05/drivers/Unread.java`
- `lab/u05/drivers/WrongRun.java`
- `lab/u05/out/ExitsMain.class`
- `lab/u05/out/ExpiryMain.class`
- `lab/u05/out/ExpiryMain.txt`
- `lab/u05/out/Main.class`
- `lab/u05/out/RulesMain.class`
- `lab/u05/out/RulesMain.txt`
- `lab/u05/out/ThreadsMain$Body.class`
- `lab/u05/out/ThreadsMain.class`
- `lab/u05/out/ThreadsMain.txt`
- `lab/u05/out/lab/oracle/Invariants.class`
- `lab/u05/out/lab/oracle/RandomOps$1.class`
- `lab/u05/out/lab/oracle/RandomOps$Body.class`
- `lab/u05/out/lab/oracle/RandomOps.class`
- `lab/u05/out/lab/u05/drivers/Trace.class`
- `lab/u05/out/lab/u05/drivers/Unread.class`
- `lab/u05/out/lab/u05/drivers/WrongRun.class`
- `lab/u05/out/lab/u05/steps/s0/Cache.class`
- `lab/u05/out/lab/u05/steps/s0/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s1/Cache.class`
- `lab/u05/out/lab/u05/steps/s1/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s1/RemovalEvent.class`
- `lab/u05/out/lab/u05/steps/s1/RemovalListener.class`
- `lab/u05/out/lab/u05/steps/s1/Run.class`
- `lab/u05/out/lab/u05/steps/s2/Cache.class`
- `lab/u05/out/lab/u05/steps/s2/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s2/RemovalCause.class`
- `lab/u05/out/lab/u05/steps/s2/RemovalEvent.class`
- `lab/u05/out/lab/u05/steps/s2/RemovalListener.class`
- `lab/u05/out/lab/u05/steps/s2/Run.class`
- `lab/u05/out/lab/u05/steps/s3/Cache.class`
- `lab/u05/out/lab/u05/steps/s3/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s3/RemovalCause.class`
- `lab/u05/out/lab/u05/steps/s3/RemovalEvent.class`
- `lab/u05/out/lab/u05/steps/s3/RemovalListener.class`
- `lab/u05/out/lab/u05/steps/s3/Run.class`
- `lab/u05/out/lab/u05/steps/s4/Cache.class`
- `lab/u05/out/lab/u05/steps/s4/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s4/Run.class`
- `lab/u05/out/lab/u05/steps/s5/Cache.class`
- `lab/u05/out/lab/u05/steps/s5/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s5/Run.class`
- `lab/u05/out/lab/u05/steps/s6/Cache.class`
- `lab/u05/out/lab/u05/steps/s6/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s6/CacheStats.class`
- `lab/u05/out/lab/u05/steps/s6/Run.class`
- `lab/u05/out/lab/u05/steps/s7/Cache.class`
- `lab/u05/out/lab/u05/steps/s7/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s7/Run.class`
- `lab/u05/out/lab/u05/steps/s8/Cache.class`
- `lab/u05/out/lab/u05/steps/s8/CacheBuilder.class`
- `lab/u05/out/lab/u05/steps/s8/Run$Nosy.class`
- `lab/u05/out/lab/u05/steps/s8/Run.class`
- `lab/u05/out/lab/u05/wrong/Cache.class`
- `lab/u05/out/lab/u05/wrong/CacheBuilder.class`
- `lab/u05/out/models/Audit.class`
- `lab/u05/out/models/CacheStats.class`
- `lab/u05/out/models/Clock.class`
- `lab/u05/out/models/ExpiryHeap$Due.class`
- `lab/u05/out/models/ExpiryHeap.class`
- `lab/u05/out/models/ManualClock.class`
- `lab/u05/out/models/Node.class`
- `lab/u05/out/models/NodeList$1.class`
- `lab/u05/out/models/NodeList.class`
- `lab/u05/out/models/RemovalCause.class`
- `lab/u05/out/models/RemovalEvent.class`
- `lab/u05/out/services/Cache.class`
- `lab/u05/out/services/CacheBuilder.class`
- `lab/u05/out/strategies/ClockPolicy$1.class`
- `lab/u05/out/strategies/ClockPolicy.class`
- `lab/u05/out/strategies/EvictionPolicy.class`
- `lab/u05/out/strategies/ExpireAfterAccess.class`
- `lab/u05/out/strategies/ExpireAfterWrite.class`
- `lab/u05/out/strategies/ExpiryPolicy.class`
- `lab/u05/out/strategies/FifoPolicy.class`
- `lab/u05/out/strategies/LfuPolicy$1.class`
- `lab/u05/out/strategies/LfuPolicy.class`
- `lab/u05/out/strategies/LruPolicy.class`
- `lab/u05/out/strategies/Policies.class`
- `lab/u05/out/strategies/RemovalListener.class`
- `lab/u05/run-all.sh`
- `lab/u05/runs/absorb-before.txt`
- `lab/u05/runs/absorb-reference.txt`
- `lab/u05/runs/exits.txt`
- `lab/u05/runs/grade-reference.txt`
- `lab/u05/runs/main.txt`
- `lab/u05/runs/oracle.txt`
- `lab/u05/runs/s1.txt`
- `lab/u05/runs/s2.txt`
- `lab/u05/runs/s3.txt`
- `lab/u05/runs/s4.txt`
- `lab/u05/runs/s5.txt`
- `lab/u05/runs/s6.txt`
- `lab/u05/runs/s7.txt`
- `lab/u05/runs/s8.txt`
- `lab/u05/runs/same.txt`
- `lab/u05/runs/tower.txt`
- `lab/u05/runs/trace.json`
- `lab/u05/runs/trace.txt`
- `lab/u05/runs/unread.txt`
- `lab/u05/runs/wrong.txt`
- `lab/u05/steps/s0/Cache.java`
- `lab/u05/steps/s0/CacheBuilder.java`
- `lab/u05/steps/s1/Cache.java`
- `lab/u05/steps/s1/CacheBuilder.java`
- `lab/u05/steps/s1/RemovalEvent.java`
- `lab/u05/steps/s1/RemovalListener.java`
- `lab/u05/steps/s1/Run.java`
- `lab/u05/steps/s2/Cache.java`
- `lab/u05/steps/s2/CacheBuilder.java`
- `lab/u05/steps/s2/RemovalCause.java`
- `lab/u05/steps/s2/RemovalEvent.java`
- `lab/u05/steps/s2/RemovalListener.java`
- `lab/u05/steps/s2/Run.java`
- `lab/u05/steps/s3/Cache.java`
- `lab/u05/steps/s3/CacheBuilder.java`
- `lab/u05/steps/s3/RemovalCause.java`
- `lab/u05/steps/s3/RemovalEvent.java`
- `lab/u05/steps/s3/RemovalListener.java`
- `lab/u05/steps/s3/Run.java`
- `lab/u05/steps/s4/Cache.java`
- `lab/u05/steps/s4/CacheBuilder.java`
- `lab/u05/steps/s4/Run.java`
- `lab/u05/steps/s5/Cache.java`
- `lab/u05/steps/s5/CacheBuilder.java`
- `lab/u05/steps/s5/Run.java`
- `lab/u05/steps/s6/Cache.java`
- `lab/u05/steps/s6/CacheBuilder.java`
- `lab/u05/steps/s6/CacheStats.java`
- `lab/u05/steps/s6/Run.java`
- `lab/u05/steps/s7/Cache.java`
- `lab/u05/steps/s7/CacheBuilder.java`
- `lab/u05/steps/s7/Run.java`
- `lab/u05/steps/s8/Cache.java`
- `lab/u05/steps/s8/CacheBuilder.java`
- `lab/u05/steps/s8/Run.java`
- `lab/u05/wrong/Cache.java`
- `lab/u05/wrong/CacheBuilder.java`
