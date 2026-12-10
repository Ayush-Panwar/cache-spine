# stage-03-expiry — what changed since stage-02-rules

Recorded by `node ../record-diff.js` at 2026-10-03T07:27:01Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `ExpiryMain.java` | new | 66 lines, all new |
| `Main.java` | changed | +6 added, ~0 changed, -0 removed |
| `RulesMain.java` | same | unchanged |
| `models/Audit.java` | changed | +7 added, ~0 changed, -0 removed |
| `models/Clock.java` | new | 11 lines, all new |
| `models/ExpiryHeap.java` | new | 43 lines, all new |
| `models/ManualClock.java` | new | 16 lines, all new |
| `models/Node.java` | changed | +2 added, ~0 changed, -0 removed |
| `models/NodeList.java` | same | unchanged |
| `services/Cache.java` | changed | +85 added, ~6 changed, -1 removed |
| `services/CacheBuilder.java` | new | 75 lines, all new |
| `strategies/ClockPolicy.java` | same | unchanged |
| `strategies/EvictionPolicy.java` | same | unchanged |
| `strategies/ExpireAfterAccess.java` | new | 16 lines, all new |
| `strategies/ExpireAfterWrite.java` | new | 16 lines, all new |
| `strategies/ExpiryPolicy.java` | new | 14 lines, all new |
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
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u03-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u03/drill/Absorb.java`
- `lab/u03/drill/Grade.java`
- `lab/u03/drill/absorb.sh`
- `lab/u03/drill/grade.sh`
- `lab/u03/drill/reference/services/Cache.java`
- `lab/u03/drivers/Interactions.java`
- `lab/u03/drivers/NeverReturned.java`
- `lab/u03/drivers/Trace.java`
- `lab/u03/drivers/WrongRun.java`
- `lab/u03/out/ExpiryMain.class`
- `lab/u03/out/Main.class`
- `lab/u03/out/RulesMain.class`
- `lab/u03/out/lab/oracle/Invariants.class`
- `lab/u03/out/lab/oracle/RandomOps$1.class`
- `lab/u03/out/lab/oracle/RandomOps.class`
- `lab/u03/out/lab/u03/drivers/Interactions.class`
- `lab/u03/out/lab/u03/drivers/NeverReturned.class`
- `lab/u03/out/lab/u03/drivers/Trace.class`
- `lab/u03/out/lab/u03/drivers/WrongRun.class`
- `lab/u03/out/lab/u03/steps/Peek.class`
- `lab/u03/out/lab/u03/steps/Spy.class`
- `lab/u03/out/lab/u03/steps/s1/Cache.class`
- `lab/u03/out/lab/u03/steps/s1/Run.class`
- `lab/u03/out/lab/u03/steps/s2/Cache.class`
- `lab/u03/out/lab/u03/steps/s2/Run.class`
- `lab/u03/out/lab/u03/steps/s3/Cache.class`
- `lab/u03/out/lab/u03/steps/s3/Run.class`
- `lab/u03/out/lab/u03/steps/s4/Cache.class`
- `lab/u03/out/lab/u03/steps/s4/Run.class`
- `lab/u03/out/lab/u03/steps/s5/Cache.class`
- `lab/u03/out/lab/u03/steps/s5/Run.class`
- `lab/u03/out/lab/u03/steps/s6/Cache.class`
- `lab/u03/out/lab/u03/steps/s6/Run.class`
- `lab/u03/out/lab/u03/steps/s7/Cache.class`
- `lab/u03/out/lab/u03/steps/s7/CacheBuilder.class`
- `lab/u03/out/lab/u03/steps/s7/Run.class`
- `lab/u03/out/lab/u03/wrong/Cache.class`
- `lab/u03/out/lab/u03/wrong/CacheBuilder.class`
- `lab/u03/out/models/Audit.class`
- `lab/u03/out/models/Clock.class`
- `lab/u03/out/models/ExpiryHeap$Due.class`
- `lab/u03/out/models/ExpiryHeap.class`
- `lab/u03/out/models/ManualClock.class`
- `lab/u03/out/models/Node.class`
- `lab/u03/out/models/NodeList$1.class`
- `lab/u03/out/models/NodeList.class`
- `lab/u03/out/services/Cache.class`
- `lab/u03/out/services/CacheBuilder.class`
- `lab/u03/out/strategies/ClockPolicy$1.class`
- `lab/u03/out/strategies/ClockPolicy.class`
- `lab/u03/out/strategies/EvictionPolicy.class`
- `lab/u03/out/strategies/ExpireAfterAccess.class`
- `lab/u03/out/strategies/ExpireAfterWrite.class`
- `lab/u03/out/strategies/ExpiryPolicy.class`
- `lab/u03/out/strategies/FifoPolicy.class`
- `lab/u03/out/strategies/LfuPolicy$1.class`
- `lab/u03/out/strategies/LfuPolicy.class`
- `lab/u03/out/strategies/LruPolicy.class`
- `lab/u03/out/strategies/Policies.class`
- `lab/u03/run-all.sh`
- `lab/u03/runs/absorb-before.txt`
- `lab/u03/runs/absorb-reference.txt`
- `lab/u03/runs/expiry.txt`
- `lab/u03/runs/grade-reference.txt`
- `lab/u03/runs/interactions.txt`
- `lab/u03/runs/main.txt`
- `lab/u03/runs/need-s1.txt`
- `lab/u03/runs/never-returned.txt`
- `lab/u03/runs/oracle.txt`
- `lab/u03/runs/rules.txt`
- `lab/u03/runs/s1.txt`
- `lab/u03/runs/s2.txt`
- `lab/u03/runs/s3.txt`
- `lab/u03/runs/s4.txt`
- `lab/u03/runs/s5.txt`
- `lab/u03/runs/s6.txt`
- `lab/u03/runs/s7-same.txt`
- `lab/u03/runs/s7.txt`
- `lab/u03/runs/trace.json`
- `lab/u03/runs/trace.txt`
- `lab/u03/runs/wrong.txt`
- `lab/u03/steps/Peek.java`
- `lab/u03/steps/Spy.java`
- `lab/u03/steps/s1/Cache.java`
- `lab/u03/steps/s1/Run.java`
- `lab/u03/steps/s1need/Use.java`
- `lab/u03/steps/s2/Cache.java`
- `lab/u03/steps/s2/Run.java`
- `lab/u03/steps/s3/Cache.java`
- `lab/u03/steps/s3/Run.java`
- `lab/u03/steps/s4/Cache.java`
- `lab/u03/steps/s4/Run.java`
- `lab/u03/steps/s5/Cache.java`
- `lab/u03/steps/s5/Run.java`
- `lab/u03/steps/s6/Cache.java`
- `lab/u03/steps/s6/Run.java`
- `lab/u03/steps/s7/Cache.java`
- `lab/u03/steps/s7/CacheBuilder.java`
- `lab/u03/steps/s7/Run.java`
- `lab/u03/wrong/Cache.java`
- `lab/u03/wrong/CacheBuilder.java`
