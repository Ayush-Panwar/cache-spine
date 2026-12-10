# The ladder round (unit 18)

A cold round in four parts, 75 minutes, from an empty file. The page is `prep/u18.html`; take the
round from the page, not from this folder.

**Before the round is over, open nothing here except `attempt/`.** `lab/` holds the tests, which
name the methods of the parts you have not been given yet, and `model/` is the answer.

## What you write

`attempt/KeyValueStore.java`: a public class with no package line. Any other classes it needs go
beside it in `attempt/`.

## How it is graded

From this folder:

    bash part1.sh        part 1
    bash part2.sh        part 1 run again, then part 2
    bash part3.sh        parts 1 and 2 run again, then part 3
    bash part4.sh        parts 1 to 3 run again, then part 4

Each prints one line per requirement (`ok` or `FAIL`, with what it got) and ends in one line that
starts `VERDICT: PASS` or `VERDICT: FAIL`. The page asks for that line to open the next part.
`bash grade.sh N some/folder` grades any other folder.

## What is here (for after the round)

- `model/part1` .. `model/part4`: the model answer as it stood when each part passed. Each folder
  compiles alone and holds a `DIFF.json` against the part before it.
- `lab/oracle/`: `Part1.java` .. `Part4.java`, one check per requirement line and one seeded run
  against a simple model each; `Grade.java` runs the parts asked for; `Check.java` counts.
- `lab/wrong/part3`, `lab/wrong/part4`: two reasonable answers the grader refuses.
- `lab/drivers/Trace.java`: records the ten steps the page's stepper shows.
- `lab/record.js`: the diffs, and the cost of each part to the parts before it.
- `lab/run-all.sh`: makes every recording in `lab/runs/` again. Each ends in a VERDICT line.
