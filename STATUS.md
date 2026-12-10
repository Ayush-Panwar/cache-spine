# STATUS — the cache spine

Plan approved 2026-10-02 (`plan/PLAN.md`). **Design-first, approved 2026-10-03:** the destination
is built and run (`design/DESIGN.md`, `design/final/`, `design/stages/`, `design/STAGES.md`), and
`plan/PLAN.md` sections 3 and 3b are rewritten from the stages. 23 units; study order u01 to u13,
u21, u22, u23, u14, u15, u16, u17, u18, u19, u24 (u20 was cut and stays unused).

## The rule every session follows

`bash prep/start.sh uNN`, state the three hashes, build the one unit named in the last section of
this file, run `stage.sh`, `unit.sh` and `look.sh` once each, write the report section with its
"Wrong or unsure" list, advance the last section of this file and `NEXT-SESSION.md`, stop. No
verify. Nothing in the background. No agent.

**Every unit builds toward `design/final/` (`CORRECTIONS.md` T10).** Its stage must end as
`design/stages/<its stage>/`: it copies the SHAPE from there, grows it on the page, and never
reshapes an earlier stage. `stage.sh` prints a WARN for every file that differs from the target.
Nothing under `design/` is edited by a unit.

**When you advance this file by script,** match the heading of the last section at the start of
a line. A session once searched for its text anywhere, found it inside a sentence above, and cut
the file there. Editing with the Edit tool avoids it.

## Done

No unit that stands. Three sets of builds are kept, unlinked, in `prep/_superseded/`; nothing is
copied from them:
- units one, two and three as built 2026-10-02, before the destination was fixed;
- unit one as built 2026-10-03 against the first peel of the design. It matched its target, 7 of
  7 files, and its report found the target itself at fault: 40 lines wider than the 84 columns a
  page holds, and three `NodeList` members that no step of stage 1 needs.

2026-10-03, the design session:
- `design/` (the tagged tower, 16 stages, the final solution, the runs), `plan/PLAN.md` sections
  3 and 3b, the plan tables, rule T10 in `BRIEF.md`, `CORRECTIONS.md`, `prep/start.sh`, and the
  target check in `prep/stage.sh`.
- After unit one's report: every line of the target is now within 84 columns (0 wider, counted
  in `design/RUN.txt`); `NodeList`'s counter, `size` and `isEmpty` arrive in stage 2, with LFU and
  CLOCK, which ask for them; stage 1's comments say "the list", not "the rule".

- u01, "The core, from a blank file, in forty minutes" (`stage-01-core`), built 2026-10-03: 7 of 7 files identical to the target, grown in eight run steps, 39 min read + 40 min rep; one page warning left (no grader self-test, by ruling). Report: `prep/REPORT.md`, "## Unit one".
- u02, "One seam, many rules, and a rule changed while it runs" (`stage-02-rules`), built 2026-10-03: 14 of 14 files identical to the target, the seam grown in eight run steps, 53 min read + 30 min rep; three page warnings left (two rule names with digits, no grader self-test, four 69-column lines in side-by-side views), and `look.sh` was run before those views were narrowed. Report: `prep/REPORT.md`, "## Unit two".

- u03 to u06, built 2026-10-03 AT THE SAME TIME by `prep/chain-par.js` (learner ruling: "i want 4
  chain at the same time"): each stage identical to its target (22, 23, 28 and 30 files); $8.36,
  $7.74, $8.15, $6.75, $31.00 together, 62 minutes wall clock. Reports merged into
  `prep/REPORT.md` by `prep/merge-reports.js` (originals in `prep/reports/`); minutes in
  `units.tsv` (u03 56+40, u04 51+30, u05 45+35, u06 44+25). Design points they found:
  `design/FOLLOW-UPS.md`. After them, diffs wider than a half column are stacked: look pass over
  u01 to u06, 90 combinations, 0 broken.

**How units are built now (learner rulings 2026-10-03).** First "build units one, two and three",
then "i want 4 chain at the same time". Units are built four at a time by
`node prep/chain-par.js --units uA,uB,uC,uD`: each starts from `design/stages/<previous>`, writes
`prep/reports/<unit>.md`, and touches no handoff; then `node prep/merge-reports.js`, a check of
each stage against its target, and this file. The learner has not yet read any unit (Stop 2 is
still owed: units one and two first).

- u07 to u24, built 2026-10-03 by `prep/waves.js`, started detached (learner ruling: "please dont
  stop, run chain parallel to speed up the process"), four at a time: u07-u10 $26.70; u11, u12,
  u13, u21 $26.55; u22, u23, u15, u16 $26.64; u14, u17, u18, u19 $21.89; u24 $5.18. Every stage
  identical to its target (33, 40, 42, 46, 50, 54, 57, 65, 69 and 72 files). Log:
  `prep/chain/WAVES.md`; reports merged into `prep/REPORT.md`.
- **All 23 units built.** $156.35 priced in all (the last build of each unit), 6.6% of a Max
  week. Page checks: 4 of 31 warn (digits in rule names; the grader self-tests the no-verify
  ruling forbids; three words used before they are taught; run outputs over 96 columns). Look
  pass over all 23 pages: 294 combinations, 0 broken, 16 worth a look. `VARIANT-DECK.md`: the
  spine's placement added to all 46 cards (`plan/update-variant-deck.js`).

## Next

1. **Stop 2, owed: the learner reads.** Units one and two first (`prep/u01.html`, `prep/u02.html`),
   for voice, teaching and look; then any others. Every ruling from that reading comes first.
2. **The design follow-up batch** (`design/FOLLOW-UPS.md`: 15 points the units found in the
   target; the most important is number 7, under write-through a read waits for another thread's
   store call). Each changes `design/tower/`; the pages that show a changed file are then touched
   once, in parallel, with `prep/chain-par.js`. Best done together with the rulings from step 1.
3. Then `FLOOR.md`: this prep's own lines, extracted from the finished pages (BRIEF.md, last
   paragraph).
