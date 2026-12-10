# Design the destination first, then the prep

Learner ruling 2026-10-03: "I want to plan the whole optimal, interviewer-intuitive solution with all
the variants or axes on it, and then design the prep." Units one and two were built stage by stage
with no fixed destination, and unit two reshaped unit one's entry (links moved off `Entry` into a
second node class): patching. This session fixes the destination first. Do not run the chain until
it is done and approved.

Open a fresh session in `D:\LLD-trial\cache-spine` (Opus 5.5, medium effort) and paste everything
below the line.

---

Use the lld-prep skill. This session DESIGNS AND BUILDS THE FINAL REFERENCE SOLUTION for the cache
spine, then re-derives the prep from it. It builds no unit page.

Read first: `BRIEF.md` (whole), `CORRECTIONS.md` T1 to T9, `plan/PLAN.md` sections 1 to 8 and 3b,
`D:/LLD-trial/VARIANT-DECK.md` (cache and key-value section), `plan/ANNEX-BRIEFS.md`. You may read
`D:/LLD-trial/cache3` stage code and `D:/LLD/ratelimiter/reference/12-spring` for how a finished
tower looks. Do all the work in this session; never launch an agent; no git commit; no verify.

## Part 1: the destination (one design that carries every variant)

Design ONE final solution: the cache with every concern of the plan on it (rules, expiry, threads,
exits and statistics, byte budget, loading, the store, dependencies I and II, levels, wrappers if
kept, the assembly, and the key-value track: transactions with nesting, undo / redo, durability),
plus the place where every variant card plugs in.

It must be:
- **Interviewer-intuitive.** The shapes and names an interviewer expects: a `Node<K, V>` holding key,
  value and its `prev` / `next` links (learner's choice, 2026-10-03: no separate `Entry`, no second
  node class inside a rule); a map from key to node; one lookup per hit; the eviction rule as a
  Strategy that is handed the node; standard pattern names used where the code has them. Where the
  textbook answer and the best answer differ, choose the one you can defend aloud, and say why.
- **Optimal.** State the complexity of every public operation and meet the best known bound for it
  (O(1) get / put for LRU and LFU, O(log n) only where a heap is needed, and so on).
- **Stable.** Every core shape (the node and its fields, the cache's fields, the rule interface, the
  exit funnel, the lock, the builder) is chosen so that every concern and every card EXTENDS it and
  none RESHAPES it.

Write `design/DESIGN.md`:
1. The class diagram and package layout of the final solution.
2. The node: every field it ends with, and which concern adds each.
3. Every seam (interface), its final methods, and which concern adds each method.
4. The full `put`, `get` and `remove` sequences, in order, with why the order is what it is.
5. A table: every plan concern and every variant card (C01 to the last, G01 to the last) against
   "where it lands": a new class behind which seam, a new field on which shape, or a new method.
   Any cell that would force a reshape of an earlier shape means the design is wrong: fix the
   design, do not accept the reshape.
6. Patterns and principles, each with the class that carries it and the sentence to say.
7. The decisions an interviewer would challenge, each with the alternative and why it lost.

## Part 2: build it and prove it

Build the final solution as real code in `design/final/` (same packages as the stages), compile it
and run it: a demo per concern, the one invariants sheet, and the random-operation oracle over the
whole stack with every concern on. Record what ran. A design that has not run is not a design.

## Part 3: peel it back into stages

Derive the stage order by REMOVING concerns from the final solution, last first, until only the
40-minute core is left. Rules:
- **Stage N is a subset of stage N+1.** A later stage may add a class, a field, a method, or lines
  inside a method. It may not rename, move, or change the type or signature of anything an earlier
  stage shipped. Check this by script over consecutive stages and print the count of reshapes; the
  target is 0. Any reshape you keep must be listed with its reason for the learner to rule on.
- Each stage still compiles, runs, and passes the sheet for the concerns it has.
- Stage one is what an interviewer wants to see typed first: one class, `Node`, the map, the list.
  A piece arrives at the stage that first needs it (the "grow it" rule stands); the difference now is
  that its final shape is already known, so it arrives in that shape.
Write the stages to `design/stages/` and `design/STAGES.md` (per stage: what is added, the files
touched, the reshape count).

## Part 4: re-plan the prep from the stages

Rewrite `plan/PLAN.md` section 3 (and 3b) from `design/STAGES.md`: unit order, what each unit adds,
the interactions it forces, its invariants, its rep, its evidence. Say what happens to the built
units one and two (rebuild from the new stages). Give units, hours, cost ($ and share of a Claude Max
week at $23.55 per 1%).

Then STOP and ask the learner to approve the design and the new plan. After approval: update
`plan/units.tsv`, `STATUS.md`, `NEXT-SESSION.md` (unit one), and add to `BRIEF.md`, `prep/start.sh`
and `CORRECTIONS.md` (T10) the rule: every unit builds toward `design/final/`; it copies the shape
from `design/stages/`, grows it on the page, and never reshapes an earlier stage.
