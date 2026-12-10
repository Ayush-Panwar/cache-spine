# BRIEF — the cache spine: one cache, stacked stage by stage

Built with the `lld-prep` skill, in `D:/LLD-trial/cache-spine`. Planned and approved 2026-10-02;
the destination designed, built and approved 2026-10-03 (`design/DESIGN.md`, tower rule 10).
The plan is `plan/PLAN.md` (with `plan/ANNEX-CHECKLIST.md` and `plan/ANNEX-BRIEFS.md`); the evidence
is `research/DELTA.md`. This file is what every unit's session holds itself to. Where this BRIEF and
the skill differ, the learner's rulings below win; each one is dated.

## The problem

An in-memory cache, and then a key-value store on the same core. The learner already studied every
concept in depth in an earlier prep (`D:/LLD-trial/cache3`, 50 units), where each concept lived on
its own class and nothing was stacked. What they lack is the interview shape: a core written from a
blank file in about 40 minutes, every concern stacked onto that one product, and new requirements
absorbed under time. This prep is that, and only that.

## The learner

- Java. Studies in sittings; time is not a concern, and a unit is never split for length.
- Met every concept already, but **nothing is shown finished first (ruling 2026-10-03, CORRECTIONS
  T8).** Every piece of code a page shows is GROWN: start from the simplest version that runs (for a
  later unit, the previous stage as it stands), meet a need it cannot serve (shown by a run), add the
  one piece that serves it, name it then. A method, field or class appears at the step that needs it,
  never earlier. The stacking is derived the same way. The earlier prep is LINKED for extra depth,
  never as a substitute for the derivation on this page.
- **Patterns and principles are named (ruling 2026-10-03, CORRECTIONS T9).** Wherever the code uses
  a design pattern or obeys a design principle, the page names it by its interview name after the
  code that earned it, gives the sentence to say, what it bought here, and where it would be wrong.
  Each unit ends with a "patterns and principles in this stage" table.
- Desktop only: 1280, 1440, 1920.

## The tower (the rule the whole prep exists for)

1. One product. Each stage is the WHOLE previous stage plus one concern.
2. A concern, once in, is never switched off. Every later feature is written to hold it: thread-safe
   from stage 4, every exit through the one funnel from stage 5, a refused operation changes nothing
   from stage 6.
3. Every concern has a neutral default (no TTL means never expires; no weigher means weight 1), so
   an earlier entry file prints on a later stage what it printed before.
4. `Main.java` stays small: the numbered requirements, the out-of-scope line, the ledger, the core
   demo. Each concern has one entry file at the stage root. No stage reprints earlier demos.
5. One invariant sheet and one random-operation oracle (`lab/oracle/`), carried forward and grown by
   every stage. Each stage forces the interactions its plan row names.
6. Each stage's page carries a rebuild rep from the previous stage (from empty in unit 1) and one
   timed "absorb it" rep.
7. The design decisions are fixed in `design/DESIGN.md`: one funnel for every exit; decide, then
   mutate; the lock inside the product and the caller's code never under it; neutral defaults.
   The `put`, `get` and `remove` sequences are in its section 4. Where `plan/PLAN.md` sections 2
   and 7 differ from it, `design/DESIGN.md` is right. A unit that finds a decision wrong says so
   in its report; it does not quietly build something else.
8. Hooks arrive with their need, in their final form (rulings 2026-10-03). Unit one is three
   product files: `Node`, `NodeList`, and ONE class `Cache` with the map and the list, no seam.
   Unit two extracts the eviction seam from that working cache and shows the diff; the rule is
   handed the node, and its four methods (`onInsert`, `onAccess`, `onRemove`, `coldFirst`) all
   arrive there, each with a need in stage 2. The builder arrives in stage 3, the one funnel in
   stage 5, decide-then-mutate in stage 6, `protects` in stage 10, `admit` in stage 12.
9. Exceptions, recorded: striping is run in stage 4's lab and not carried; more than one machine is
   spoken; the other eviction rules are links.
10. **The destination is fixed (ruling 2026-10-03, CORRECTIONS T10).** The final solution is
    built and runs in `design/final/`; the stages are peeled from it into `design/stages/`
    (`design/STAGES.md` says what each adds). Every unit builds toward `design/final/`: it copies
    the SHAPE from `design/stages/<its stage>/`, grows it on the page, and never reshapes an
    earlier stage. A later stage may add a class, a field, a method, or lines inside a method; it
    may not rename, move, or change the type or signature of anything an earlier stage shipped.
    The one ruled exception: in stage 2, `Cache.list` becomes `Cache.policy`. A unit never edits
    `design/`. `stage.sh` warns on every file that differs from the target.

## The learner's rulings (dated; all in force)

- No splitting a unit for length; no renumbering (2026-09-25). Unit ids are fixed; study order is
  u01 to u13, u21, u22, u23, u14 to u19, u24. u20 was cut at approval and stays unused.
- **No verify and no blocking process (2026-10-02).** No `verify.sh`, no planted-defect or evasion
  trials, no check that stops a unit, no waiting on other processes. A unit's session compiles and
  runs its stage once (`bash prep/stage.sh`), looks at its page (`bash prep/unit.sh`,
  `bash prep/look.sh`), and writes what is wrong in its report section under "Wrong or unsure".
- **Every reference to the earlier prep on a page is a link that opens its page (2026-10-02),**
  written with `c3()` / `c3file()`. Relative links; the viewer is `prep/build/out/serve.js`, root
  `D:/LLD-trial`, port 8732.
- The earlier prep's byte-budget defect is a NAMED EXHIBIT (2026-09-27): unit 6 names it, shows its
  run, and the spine's own code avoids it (decide, then mutate).
- Transactions with nesting, undo and redo, and durability are BUILT here, on the same core with no
  capacity set (2026-10-02): units 21 to 23, and a cold round on the Heizen brief (unit 24).
- Teach as a beginner's derivation (2026-09-23). No unit is a style template (2026-09-23).
- Explanations sit beside the code they explain, as notes on its lines; never a figure or list that
  points at line numbers away from the file.
- One fresh MAIN session per unit; never an agent or subagent. Everything stays local: nothing is
  published, deployed or sent anywhere. No git commit.
- Opus 5.5, medium effort, no ultrathink (2026-09-22, 2026-09-24).
- Every cost answer gives priced tokens AND the Claude Max weekly share ($23.55 per 1%).
- Never touch another unit's finished work except a correction that must reach every later stage
  that still holds the class; say so in the report.

## What you may read

- This folder, and first of all your target stage in `design/stages/` and the parts of
  `design/DESIGN.md` about it. `D:/LLD-trial/cache3` for the concept you are stacking: its unit page, its stage
  code, its lesson source for the page mechanics. Copy no code from it.
- `D:/LLD/ratelimiter/reference/` for the tower's structure only.
- NOT: the question bank, `cache3`'s research files, `BRIEF.md`, `STATUS.md`, `CORRECTIONS.md` or
  `prep/REPORT.md` whole (grep the slice you need).

## The floor

`FLOOR.md` is the earlier prep's floor. The lines this prep moves are in `plan/PLAN.md` section 11.
The planted-defect and evasion lines are down to zero by the learner's no-verify ruling.

## Two stops

Stop 1 (the plan) was passed 2026-10-02. Stop 2 is unit one: the chain pauses after it, and the
learner reads it for voice, teaching and look before the rest is built.

## Running a unit

`bash prep/start.sh uNN` first; state the three hashes it prints. Build the unit. Run the three
commands once. Append "## Unit <number in words>" to `prep/REPORT.md` with a "Wrong or unsure" list.
Correct the unit's minutes in `prep/plan/units.tsv`. Advance `STATUS.md` "## Next" and the prompt
block in `NEXT-SESSION.md` to the next unit in study order. Do not start the next unit.

When the last unit is built: write this prep's own lines into `FLOOR.md`, and update the prep column
of `D:/LLD-trial/VARIANT-DECK.md` for every card in `plan/PLAN.md` section 8.
