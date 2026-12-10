# stage-01-core — what changed since nothing (this is the first stage)

Recorded by `node ../record-diff.js` at 2026-10-03T05:57:00Z. The unit page reads this
file to mark its code; a mark on the page that is not here fails the build, and so
does a file here that the page does not show.

| file | status | lines |
|---|---|---|
| `Main.java` | new | 58 lines, all new |
| `models/Audit.java` | new | 15 lines, all new |
| `models/Node.java` | new | 17 lines, all new |
| `models/NodeList.java` | new | 63 lines, all new |
| `services/Cache.java` | new | 83 lines, all new |


**No file was removed.** Nothing present at the previous stage is missing here.

## This stage's lab

Drivers, wrong versions, drills and recorded runs. They belong to this stage only and
are not carried into the next one; to re-run an earlier demo, open the earlier stage.

- `lab/entries/Main.txt`
- `lab/entries/compile.txt`
- `lab/entries/oracle.txt`
- `lab/entries/u01-run-all.txt`
- `lab/oracle/Invariants.java`
- `lab/oracle/RandomOps.java`
- `lab/u01/drill/Grade.java`
- `lab/u01/drill/grade.sh`
- `lab/u01/drivers/Count.java`
- `lab/u01/drivers/Trace.java`
- `lab/u01/drivers/WrongRun.java`
- `lab/u01/out/Main.class`
- `lab/u01/out/lab/oracle/Invariants.class`
- `lab/u01/out/lab/oracle/RandomOps$1.class`
- `lab/u01/out/lab/oracle/RandomOps.class`
- `lab/u01/out/lab/u01/drivers/Count.class`
- `lab/u01/out/lab/u01/drivers/Trace.class`
- `lab/u01/out/lab/u01/drivers/WrongRun.class`
- `lab/u01/out/lab/u01/steps/s1/Cache.class`
- `lab/u01/out/lab/u01/steps/s1/Run.class`
- `lab/u01/out/lab/u01/steps/s2/Cache.class`
- `lab/u01/out/lab/u01/steps/s2/Run.class`
- `lab/u01/out/lab/u01/steps/s3/Cache.class`
- `lab/u01/out/lab/u01/steps/s3/Run.class`
- `lab/u01/out/lab/u01/steps/s4/Cache.class`
- `lab/u01/out/lab/u01/steps/s4/Node.class`
- `lab/u01/out/lab/u01/steps/s4/Run.class`
- `lab/u01/out/lab/u01/steps/s5/Cache.class`
- `lab/u01/out/lab/u01/steps/s5/Run.class`
- `lab/u01/out/lab/u01/steps/s6/Cache.class`
- `lab/u01/out/lab/u01/steps/s6/NodeList$1.class`
- `lab/u01/out/lab/u01/steps/s6/NodeList.class`
- `lab/u01/out/lab/u01/steps/s6/Run.class`
- `lab/u01/out/lab/u01/steps/s7/Cache.class`
- `lab/u01/out/lab/u01/steps/s7/Run.class`
- `lab/u01/out/lab/u01/steps/s8/Cache.class`
- `lab/u01/out/lab/u01/steps/s8/Run$Probe.class`
- `lab/u01/out/lab/u01/steps/s8/Run.class`
- `lab/u01/out/lab/u01/wrong/Cache.class`
- `lab/u01/out/models/Audit.class`
- `lab/u01/out/models/Node.class`
- `lab/u01/out/models/NodeList$1.class`
- `lab/u01/out/models/NodeList.class`
- `lab/u01/out/services/Cache.class`
- `lab/u01/run-all.sh`
- `lab/u01/runs/branches.txt`
- `lab/u01/runs/grade-reference.txt`
- `lab/u01/runs/main.txt`
- `lab/u01/runs/need-s6.txt`
- `lab/u01/runs/oracle.txt`
- `lab/u01/runs/pointers.txt`
- `lab/u01/runs/s1.txt`
- `lab/u01/runs/s2.txt`
- `lab/u01/runs/s3.txt`
- `lab/u01/runs/s4.txt`
- `lab/u01/runs/s5.txt`
- `lab/u01/runs/s6.txt`
- `lab/u01/runs/s7.txt`
- `lab/u01/runs/s8.txt`
- `lab/u01/runs/trace.json`
- `lab/u01/runs/trace.txt`
- `lab/u01/runs/wrong.txt`
- `lab/u01/steps/s1/Cache.java`
- `lab/u01/steps/s1/Run.java`
- `lab/u01/steps/s2/Cache.java`
- `lab/u01/steps/s2/Run.java`
- `lab/u01/steps/s3/Cache.java`
- `lab/u01/steps/s3/Run.java`
- `lab/u01/steps/s4/Cache.java`
- `lab/u01/steps/s4/Node.java`
- `lab/u01/steps/s4/Run.java`
- `lab/u01/steps/s5/Cache.java`
- `lab/u01/steps/s5/Run.java`
- `lab/u01/steps/s6/Cache.java`
- `lab/u01/steps/s6/NodeList.java`
- `lab/u01/steps/s6/Run.java`
- `lab/u01/steps/s6need/Cache.java`
- `lab/u01/steps/s7/Cache.java`
- `lab/u01/steps/s7/Run.java`
- `lab/u01/steps/s8/Cache.java`
- `lab/u01/steps/s8/Run.java`
- `lab/u01/wrong/Cache.java`
