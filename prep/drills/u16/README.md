# Unit sixteen: four cards on the finished cache

Each folder is a copy of the final solution (`design/final`: the entry files, `models/`,
`services/`, `strategies/`, `repository/`, `lab/oracle/`) plus the card's own `lab/u16/`.
Your answer goes in the folder's `attempt/`, as one file with no package line.

| folder | you write | grade it, from inside the folder |
|---|---|---|
| `push-pull/` | `attempt/PushPull.java` | `bash lab/u16/drill/grade.sh` |
| `first-once/` | `attempt/FirstOnce.java` | `bash lab/u16/drill/grade.sh` |
| `expiring/` | `attempt/ExpiringCounter.java` | `bash lab/u16/drill/grade.sh` |
| `tests/` | `attempt/CacheTests.java` | `bash lab/u16/drill/grade.sh` (about half a minute) |

`first-once/services/Cache.java` has one method the final cache does not, `eldest()`.
No other product file differs: `node record.js` (here) compares every folder with
`design/final` and writes `lab/u16/runs/diff.txt` and `DIFF.json` in each.

In each `lab/u16/`:

- `reference/` the reference answer; `wrong/` a plausible wrong one. Open them after your
  attempt. `bash lab/u16/drill/grade.sh lab/u16/reference` grades either.
- `drill/` the grader. `drivers/` the programs behind the recordings on the page.
- `runs/` the recordings. `bash lab/u16/run-all.sh` makes them all again; each ends in a
  VERDICT line.
- `tests/lab/u16/mutants/` seven copies of one product file each, with one mistake;
  `node lab/u16/mutants/make.js` writes them again from the product.
