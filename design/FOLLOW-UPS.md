# Design follow-ups: points the units found in the target

A unit may not edit `design/` (T10), so a fault it finds in its target is reported, not fixed.
They are gathered here and applied to `design/tower/` in one batch, with the units whose pages
quote a changed file named, so their pages are touched once. Each line: where it was found, the
point, and what applying it changes.

| # | found by | the point | applying it changes |
|---|---|---|---|
| 1 | u06 report | `BytesMain` prints one line of 98 columns; a run's output box holds 96 | the text of `BytesMain`; its recording in stages 6 to 16; u06's page quotes it |
| 2 | u06 report | a weigher that returns 0 or a negative number is accepted, and a negative weight breaks the budget's arithmetic | one check in `newNode` (stage 6 on); u06's page shows `Cache.java` whole |
| 3 | u03 report | I4 (no expired entry is ever returned) is in the plan row of stage 3 but not on the stage-3 sheet; the oracle checks it only from stage 8 | a deadline model in `RandomOps` from stage 3; u03's page quotes the oracle |
| 4 | u05 report | the guard `if (lock.isHeldByCurrentThread()) return;` in `afterUnlock` has no caller that needs it in stage 5 (T8: a line arrives with its need) | move the line to the stage that first calls a public method under the lock, or say on u05's page why it is there |
| 5 | u05 report | `afterUnlock` takes the lock once more on every operation when a listener is set, even with nothing queued | a cheap check before locking; u05's page states the cost |
| 6 | u02 report | `terms`: the word "thread" is used on u02's page before unit four teaches it | u02's page only (not the design) |
| 7 | u08 report, measured | **the most important.** Under write-through, every operation ends in `afterUnlock`, `flushWanted` is true while another thread's write is still at the head of the queue, so even a read hit on another key calls `flush` and waits on `flushLock` for that thread's store call. Only the thread that queued a write should have to empty the queue before it returns | `flushWanted` asks whether THIS thread queued a write (a flag set in `write` and `erase`); stage 8 on; u08's page shows `Cache.java` whole |
| 8 | u08 report | "the cache never claims what the store refused" has a window: between the put and the store's refusal another thread can read the value | said on the page; a fix (write the store before the value is visible) costs write-through its ordering, so this stays an owned weakness unless the learner asks |
| 9 | u07, u10 reports | the sheet does not grow where the plan row says it does: I10, I11 (stage 7) and I16, I17 (stage 10) are checked by demos and by the oracle's events, not by lines in `Invariants.java`; `Audit.loading` is a set, so it cannot even show two loads of one key | `STAGES.md` says where each invariant is checked; decide whether the sheet itself should carry them |
| 10 | u09 report | `DependencyGraph.hasDependents` arrives in stage 9 but is first called in stage 10 (T8) | move it to stage 10 with a tag |
| 11 | u12 report, run | `setPolicy` empties the admission sketch: `wrap` builds a new `TinyLfuPolicy`, so right after a change of rule a key asked for once beats an entry read five times | the cache owns the sketch and hands it to the wrapper; stage 12 on; u12's page |
| 12 | u09, u10, u07 reports | run outputs of 104 to 119 columns (`DependMain`, `DepEvictMain`, `LoadingMain`, `BytesMain`); a run box holds 96 | the demos' text; their recordings in later stages; u06, u07, u09, u10 pages quote them |
| 13 | u16 report | the variant deck calls push / pull "a disguised LRU"; `DESIGN.md` section 5 lands it as FIFO (ids always increase, nothing is read back to make it hot) | the deck's card text, or section 5 |
| 14 | u23 report | I28 (a record is in the log before its change is visible) is not checked by the oracle; u23 forced one run of its own | an oracle check in the restart run |
| 15 | u21 report | a transaction applied to a cache WITH a capacity can be refused part-way (no room for its second write) and throws after the first is applied: all-or-nothing holds only with no capacity, which is the key-value track's setting | owned and said; a fix pre-computes the room for the whole set |

Fixed already in the documents (2026-10-03): `DESIGN.md` on the size of `Cache` and on what a refused
put leaves; `STAGES.md` on stage 16's re-indented lines.

Fixed already, not in the tower: diffs whose lines are wider than a half column are now stacked
(`prep/build/dsl.js`, `diffBench`), and the width check knows it. Look pass over u01 to u06
after the change: 90 combinations, 0 broken.
