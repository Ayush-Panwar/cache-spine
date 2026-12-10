# Unit twenty-four: the key-value store brief, cold, two hours, handed over

Take the round from its page, `prep/u24.html`. The page has the brief as it was given, the
clock, and the interviewer's answers behind a box that opens each one only when you ask for
it. Do not open anything under `lab/u24/` except the grader until your attempt has a verdict.

| folder | what it is |
|---|---|
| `attempt/` | where you write: `Main.java`, `models/`, `services/`, `repository/`, tests, a README |
| `lab/u24/drill/` | the grader. From this folder: `bash lab/u24/drill/grade.sh` |
| `lab/u24/model/` | the model answer: ten Java files and a README. AFTER your attempt |
| `lab/u24/wrong/` | one file: the log most people write under the clock. AFTER |
| `lab/u24/drivers/` | `OnTheStack.java`: the brief's lines asked of `design/final` |
| `lab/u24/runs/` | the recordings the page quotes. `bash lab/u24/run-all.sh` makes them again |

The grader compiles every `.java` file in `attempt/` with `lab/u24/drill/Grade.java`. It calls
only `new KeyValueStore(Path dir, LongSupplier seconds)`, `size()`, `purge()`, `close()`,
`new CommandLoop(store)`, `run(line)`, and it starts `java Main dir` as a process. It prints
what it found of the hand-over list, then one block per requirement line of the brief, and ends
in one `VERDICT` line. `bash lab/u24/drill/grade.sh lab/u24/model` grades the model.

Two of the oracle's lines (R7, R8) run eight threads. They end in the same verdict every time
on a correct store; a store with a race may pass on one run and fail on the next.

`DIFF.json` is empty on purpose: the round changes no product code. It is there because the
page system reads one from every folder whose files it shows.
