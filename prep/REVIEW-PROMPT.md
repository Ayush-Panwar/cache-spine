claude# The whole-prep review — paste as the first message of a fresh session

Run it once now, over EVERY built unit, and again every five units or so so that it covers the
new ones by fresh reading, not only by the entry each builder appends about its own unit. It is the reading a unit session should not have
to do inside its own build (a unit session that reads all 22 lessons carries ~230k tokens through
every later turn and roughly doubles its cost). Its output is a small file every unit session reads.

---

Use the lld-prep skill, and only that skill. You are not building a unit. You are the reader who
judges the whole preparation, so the sessions that build the next units know what good looks like
here and what to do better. Do all the work here; never launch an agent; everything stays local;
publish nothing; do not edit any lesson, stage or page.

1. Run `node prep/overview.js` for the shape of the prep, then read the prep itself: every lesson in
   `prep/build/lessons/uNN.js` in unit order (read the text; skim the code blocks), and the learner's
   own rulings — `grep -n "learner\|ruling" CORRECTIONS.md`, `prep/plan/DEVICES.md`, and the "What the
   learner said" parts of BRIEF.md. Open a rendered page in the browser only where the source cannot
   tell you (a drawing, a stepper).
2. Judge each unit as a LEARNER would, not by counting: does it make the idea click; does the drawing
   explain the mechanism or decorate it; does the table compare things that compete; do the stepper
   and questions make the reader predict before the reveal; does it build on what came before and
   set up what comes next; where would a learner get lost or bored.
3. Write `prep/plan/PREP-REVIEW.md`, at most about 4,000 words:
   - **The prep as a whole:** its arc, what it does consistently well, what it does consistently
     badly, what repeats, what is missing, how the recent units compare with the early ones, and
     what the learner has asked for that is still not delivered.
   - **Per unit, 3–5 lines:** the best teaching moment (name the section), the weakest, and one thing
     a later unit should borrow or avoid.
   - **For the next units:** the five most useful things a builder should know before writing,
     each tied to a named unit and section.
   Mark every judgment as yours; quote a line when you criticise one.
4. Stop with a short summary and your own cost from `node D:/LLD-trial/cost-tool/cost.js session
   <your transcript>`.
