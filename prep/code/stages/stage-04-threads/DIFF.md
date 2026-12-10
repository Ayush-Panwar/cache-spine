# stage-04-threads — what changed since stage-03-expiry

Recorded by `node ../record-diff.js` at 2026-10-03T07:15:27Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `ExpiryMain.java` | same | unchanged |
| `Main.java` | changed | +2 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `ThreadsMain.java` | new | 94 lines, all new |
| `models/Audit.java` | same | unchanged |
| `models/Clock.java` | same | unchanged |
| `models/ExpiryHeap.java` | same | unchanged |
| `models/ManualClock.java` | same | unchanged |
| `models/Node.java` | same | unchanged |
| `models/NodeList.java` | same | unchanged |
| `services/Cache.java` | changed | +181 added, ~8 changed, -20 removed |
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


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/ExpiryMain.txt`
- `lab/entries/Main.txt`
- `lab/entries/RulesMain.txt`
- `lab/entries/ThreadsMain.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u04-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u04/branch/Run.java`
- `lab/u04/branch/StripedCache.java`
- `lab/u04/drill/Absorb.java`
- `lab/u04/drill/Grade.java`
- `lab/u04/drill/absorb.sh`
- `lab/u04/drill/grade.sh`
- `lab/u04/drill/reference/services/Cache.java`
- `lab/u04/drivers/Reads.java`
- `lab/u04/drivers/Trace.java`
- `lab/u04/out/Main.class`
- `lab/u04/out/ThreadsMain$Body.class`
- `lab/u04/out/ThreadsMain.class`
- `lab/u04/out/lab/oracle/Invariants.class`
- `lab/u04/out/lab/oracle/RandomOps$1.class`
- `lab/u04/out/lab/oracle/RandomOps$Body.class`
- `lab/u04/out/lab/oracle/RandomOps.class`
- `lab/u04/out/lab/u04/branch/Run.class`
- `lab/u04/out/lab/u04/branch/StripedCache.class`
- `lab/u04/out/lab/u04/drivers/Reads$Seen.class`
- `lab/u04/out/lab/u04/drivers/Reads.class`
- `lab/u04/out/lab/u04/drivers/Trace.class`
- `lab/u04/out/lab/u04/steps/Gate$1.class`
- `lab/u04/out/lab/u04/steps/Gate$2.class`
- `lab/u04/out/lab/u04/steps/Gate$Stop.class`
- `lab/u04/out/lab/u04/steps/Gate.class`
- `lab/u04/out/lab/u04/steps/Schedules$Body.class`
- `lab/u04/out/lab/u04/steps/Schedules$Compute.class`
- `lab/u04/out/lab/u04/steps/Schedules$PutTtl.class`
- `lab/u04/out/lab/u04/steps/Schedules$Worker.class`
- `lab/u04/out/lab/u04/steps/Schedules.class`
- `lab/u04/out/lab/u04/steps/s1/Cache.class`
- `lab/u04/out/lab/u04/steps/s1/CacheBuilder.class`
- `lab/u04/out/lab/u04/steps/s1/Run.class`
- `lab/u04/out/lab/u04/steps/s2/Cache.class`
- `lab/u04/out/lab/u04/steps/s2/CacheBuilder.class`
- `lab/u04/out/lab/u04/steps/s2/Need.class`
- `lab/u04/out/lab/u04/steps/s2/Run.class`
- `lab/u04/out/lab/u04/steps/s3/Cache.class`
- `lab/u04/out/lab/u04/steps/s3/CacheBuilder.class`
- `lab/u04/out/lab/u04/steps/s3/Need.class`
- `lab/u04/out/lab/u04/steps/s3/Run.class`
- `lab/u04/out/lab/u04/steps/s4/Cache.class`
- `lab/u04/out/lab/u04/steps/s4/CacheBuilder.class`
- `lab/u04/out/lab/u04/steps/s4/Need.class`
- `lab/u04/out/lab/u04/steps/s4/Run.class`
- `lab/u04/out/lab/u04/steps/s5/Cache.class`
- `lab/u04/out/lab/u04/steps/s5/CacheBuilder.class`
- `lab/u04/out/lab/u04/steps/s5/Run.class`
- `lab/u04/out/lab/u04/wrong/rw/Cache.class`
- `lab/u04/out/lab/u04/wrong/rw/CacheBuilder.class`
- `lab/u04/out/lab/u04/wrong/rw/Run.class`
- `lab/u04/out/lab/u04/wrong/sweep/Cache.class`
- `lab/u04/out/lab/u04/wrong/sweep/CacheBuilder.class`
- `lab/u04/out/lab/u04/wrong/sweep/Run.class`
- `lab/u04/out/lab/u04/wrong/underlock/Cache.class`
- `lab/u04/out/lab/u04/wrong/underlock/CacheBuilder.class`
- `lab/u04/out/lab/u04/wrong/underlock/Run.class`
- `lab/u04/out/models/Audit.class`
- `lab/u04/out/models/Clock.class`
- `lab/u04/out/models/ExpiryHeap$Due.class`
- `lab/u04/out/models/ExpiryHeap.class`
- `lab/u04/out/models/ManualClock.class`
- `lab/u04/out/models/Node.class`
- `lab/u04/out/models/NodeList$1.class`
- `lab/u04/out/models/NodeList.class`
- `lab/u04/out/services/Cache.class`
- `lab/u04/out/services/CacheBuilder.class`
- `lab/u04/out/strategies/ClockPolicy$1.class`
- `lab/u04/out/strategies/ClockPolicy.class`
- `lab/u04/out/strategies/EvictionPolicy.class`
- `lab/u04/out/strategies/ExpireAfterAccess.class`
- `lab/u04/out/strategies/ExpireAfterWrite.class`
- `lab/u04/out/strategies/ExpiryPolicy.class`
- `lab/u04/out/strategies/FifoPolicy.class`
- `lab/u04/out/strategies/LfuPolicy$1.class`
- `lab/u04/out/strategies/LfuPolicy.class`
- `lab/u04/out/strategies/LruPolicy.class`
- `lab/u04/out/strategies/Policies.class`
- `lab/u04/run-all.sh`
- `lab/u04/runs/absorb-before.txt`
- `lab/u04/runs/absorb-reference.txt`
- `lab/u04/runs/branch.txt`
- `lab/u04/runs/grade-reference.txt`
- `lab/u04/runs/main.txt`
- `lab/u04/runs/need-s3.txt`
- `lab/u04/runs/need-s4.txt`
- `lab/u04/runs/need-s5.txt`
- `lab/u04/runs/oracle.txt`
- `lab/u04/runs/reads.txt`
- `lab/u04/runs/s1.txt`
- `lab/u04/runs/s2.txt`
- `lab/u04/runs/s3.txt`
- `lab/u04/runs/s4.txt`
- `lab/u04/runs/s5.txt`
- `lab/u04/runs/threads.txt`
- `lab/u04/runs/trace-lock.json`
- `lab/u04/runs/trace-nolock.json`
- `lab/u04/runs/trace.txt`
- `lab/u04/runs/wrong-rw.txt`
- `lab/u04/runs/wrong-sweep.txt`
- `lab/u04/runs/wrong-underlock.txt`
- `lab/u04/steps/Gate.java`
- `lab/u04/steps/Schedules.java`
- `lab/u04/steps/s1/Cache.java`
- `lab/u04/steps/s1/CacheBuilder.java`
- `lab/u04/steps/s1/Run.java`
- `lab/u04/steps/s2/Cache.java`
- `lab/u04/steps/s2/CacheBuilder.java`
- `lab/u04/steps/s2/Need.java`
- `lab/u04/steps/s2/Run.java`
- `lab/u04/steps/s3/Cache.java`
- `lab/u04/steps/s3/CacheBuilder.java`
- `lab/u04/steps/s3/Need.java`
- `lab/u04/steps/s3/Run.java`
- `lab/u04/steps/s4/Cache.java`
- `lab/u04/steps/s4/CacheBuilder.java`
- `lab/u04/steps/s4/Need.java`
- `lab/u04/steps/s4/Run.java`
- `lab/u04/steps/s5/Cache.java`
- `lab/u04/steps/s5/CacheBuilder.java`
- `lab/u04/steps/s5/Run.java`
- `lab/u04/wrong/rw/Cache.java`
- `lab/u04/wrong/rw/CacheBuilder.java`
- `lab/u04/wrong/rw/Run.java`
- `lab/u04/wrong/sweep/Cache.java`
- `lab/u04/wrong/sweep/CacheBuilder.java`
- `lab/u04/wrong/sweep/Run.java`
- `lab/u04/wrong/underlock/Cache.java`
- `lab/u04/wrong/underlock/CacheBuilder.java`
- `lab/u04/wrong/underlock/Run.java`
