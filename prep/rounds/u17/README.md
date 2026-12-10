# prep/rounds/u17: the core, cold, with a twist

| path | what it is |
|---|---|
| `PROMPT.md` | what the interviewer says at minute zero |
| `attempt/` | your blank folder. Write `TabKeeper.java` here (no package line) and whatever it needs |
| `grade.sh` | `bash grade.sh core` at minute thirty, `bash grade.sh twist` at the end |
| `grader/` | the oracle: `GradeCore.java` (requirement lines 1 to 6), `GradeTwist.java` (1 to 6 again, twice, then 7 and 8) |
| `attempt-at-core/` | made by `grade.sh core` when your core passes: the copy your twist is diffed against |
| `model/at30/`, `model/at45/` | the model answer at minute thirty and at the end. **Do not open before your attempt** |
| `wrong/core/`, `wrong/twist/` | two answers a person really writes, which the oracle refuses. Same warning |
| `lab/Trace.java` | records the model's cache under both rules through the same eight calls |
| `record.js` | the twist as a diff of folders: `DIFF.json` in each, `runs/twist-cost.txt` |
| `lab/u17/run-all.sh` | re-makes every recording in `runs/`; each ends in a VERDICT line |

`model/at30` is `design/stages/stage-01-core` (its `Node`, `NodeList` and `Cache`, without the
test hook `audit()`), plus `TabKeeper` and a `Main`. `model/at45` is the same after the seam of
`design/stages/stage-02-rules`: `EvictionPolicy`, `LruPolicy` and `LfuPolicy` as they are there,
`Policies` with two names, `Cache` without `setPolicy`.
