# Unit nineteen: the dependency round, cold, sixty minutes

Take the round from its page, `prep/u19.html`. The page has the prompt, the clock, and the
interviewer's answers behind a box that opens each one only when you ask for it. Do not open
anything under `lab/u19/` except the grader until your attempt has a verdict.

| folder | what it is |
|---|---|
| `attempt/` | where you write: `Main.java`, `models/`, `services/Cache.java` |
| `lab/u19/drill/` | the grader. From this folder: `bash lab/u19/drill/grade.sh` |
| `lab/u19/model/` | the model answer, five files. AFTER your attempt |
| `lab/u19/wrong/` | one file: the cycle test most people type under the clock. AFTER |
| `lab/u19/drivers/` | `OnTheStack.java`: four of the round's answers asked of `design/final` |
| `lab/u19/runs/` | the recordings the page quotes. `bash lab/u19/run-all.sh` makes them again |

The grader compiles every `.java` file in `attempt/` with `lab/u19/drill/Grade.java`. It calls
only `new Cache<>(capacity)`, `get`, `put`, `size`, `addDependency(child, parent)`, `order(key)`,
and, for the late question, `new Cache<>(capacity, true)`. It prints one block per requirement
line and ends in one `VERDICT` line. `bash lab/u19/drill/grade.sh lab/u19/model` grades the model.

`DIFF.json` is empty on purpose: the round changes no product code. It is there because the page
system reads one from every folder whose files it shows.
