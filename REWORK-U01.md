# Rework unit one: grow the core, do not show it finished

Open a fresh session in `D:\LLD-trial\cache-spine` (Opus 5.5, medium effort) and paste everything
below the line. Run it BEFORE the chain builds unit two. It changes the page of unit one only.

---

Use the lld-prep skill, and only that skill. Run `bash prep/start.sh u01` first and state the three
hashes it prints. `start.sh` will say unit one is already built: that is expected, this session
REWORKS it. Do not build unit two and do not change `NEXT-SESSION.md` or the "## Next" of `STATUS.md`.

**Why.** Learner, 2026-10-03, on reading unit one: "why touch unlink initially? why not add them
later with explanation, as cache3, on top of a simple cache". The page opens with "the six files, in
the order you type them"; `touch`, `unlink`, `linkHot` and the sentinel ring are there from the first
listing. Read `CORRECTIONS.md` T8 and the new rule in `BRIEF.md` ("nothing is shown finished first")
and in `start.sh` ("GROW IT").

**What to change.** Rewrite the first section of `prep/build/lessons/u01.js` so the core is GROWN,
each step with a run that shows the need (put the small step versions under
`prep/code/stages/stage-01-core/lab/u01/steps/`, each compiled and run; every number on the page from
a run):
1. A plain `HashMap` with `get` and `put`. It works and never forgets.
2. A capacity. Something must leave: which? An order of use is needed.
3. The order in a simple list (`ArrayList` or `LinkedList` of keys). Moving a key on every read
   searches the list: O(n). Run it at a size where the cost is visible, and print it.
4. The fix: the map points at a NODE of a doubly linked list. `unlink` appears here, because removing
   a known node needs both neighbours; `linkHot` appears here, because a used entry goes to one end.
5. `touch` is the two together. Then the empty-list and one-entry special cases, and the sentinel
   ring that removes them.
6. Only now: the entry as a class, the eviction seam, and the six files as the RESULT, shown whole.
Keep everything else on the page that still fits (decide-then-mutate, the wrong version, the edges,
the oracle, the stepper, the links to the earlier prep as extra depth). The product files in
`stage-01-core` do not change unless a step shows they should. The 40-minute cold rebuild follows
the same six steps, and its page text says so.

**Then.** `bash prep/stage.sh stage-01-core`, `bash prep/unit.sh u01`, `bash prep/look.sh u01`, and
look at the page in the browser. There is no verify and nothing may stop you; report anything wrong.
Correct the unit's minutes in `prep/plan/units.tsv` to what the page measures. Append a short
"### Rework 2026-10-03" under "## Unit one" in `prep/REPORT.md`: what changed, the check for every
name on the page ("which step needed it?"), and anything wrong or unsure.
