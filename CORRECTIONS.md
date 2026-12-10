# CORRECTIONS — classes of defect this prep must not repeat

Each heading is a class. A unit's report answers for every one. The first group is this prep's own;
the second is carried from the earlier cache prep, where the full entry and its reasoning live
(`D:/LLD-trial/cache3/CORRECTIONS.md`, same number; grep the heading, do not read the file whole).

## This prep's own

### T1. A concern built beside the product instead of into it
The earlier prep's sweeper ran over its own map; thread safety was an optional wrapper; the builder
built only a plain cache. Here a concern is IN the one product, on by default, and every later
stage holds it. A new class that wraps the cache to add a concern is this defect.

### T2. Store first, then find out it does not fit
The earlier prep's `put` of a held key under a byte budget stored the heavier value, then asked for
a victim; a refusing rule threw with the cache over budget. Here every operation decides everything
that could refuse it BEFORE it changes state. A refused operation leaves the cache as it was.

### T3. User code run under the lock
A weigher, a loader, a listener, a recompute function or a store call under the cache's lock is a
deadlock or a stall waiting to happen. They run outside it; events are queued under it and
delivered after it.

### T4. An entry file that grows with every stage
The earlier prep's `Main.java` reached 2,411 lines because every stage reprinted every earlier
demo. Here `Main.java` holds the core demo only, and each concern has one small entry file.

### T5. A heredoc that halves backslashes
Writing a file with a shell heredoc on this machine silently turns `\\` into `\`. Write files with
the Write and Edit tools.

### T6. The earlier prep named in plain words
Every mention of the earlier prep on a page is a link made with `c3()` or `c3file()`.

### T8. The finished code shown first, with the reason one link away
Unit one (2026-10-02) opened with "the six files, in the order you type them": `touch`, `unlink`
and the sentinel ring were there from the first listing, explained by a link to the earlier prep.
The learner (2026-10-03): "why touch unlink initially? why not add them later with explanation, on
top of a simple cache". Cause: this prep's rule said "derive the stacking, not the concept", which
left unit one, with nothing to stack on, as a finished listing. Rule now: every piece is grown from
the simplest running version, at the step that needs it, with the run that shows the need; the
finished files come last. For the core: a plain map; a capacity, so something must leave; an order
kept in a simple list and its O(n) move, run; the map pointing at a node of a doubly linked list,
which is where unlink and linkHot appear; touch as the two together; the sentinel; then the finished
files. The seam is NOT in unit one: unit two extracts it from the working cache, as a recorded diff.
Each hook arrives with the stage that needs it, in its final form (T10 says which stage: the rule's four methods are all in stage 2). Check a page by asking of each name: which step needed it?

### T9. A pattern used and never named
Units one and two (2026-10-03) built a Strategy (the eviction rule behind an interface), a factory
(`Policies.byName`) and encapsulation of the list, and the pages named none of them: "strategies"
appeared only as a folder name, and no principle was named at all. The learner: "are we also obeying
or referencing design patterns or design principles and also mentioning them". An interviewer asks
"which patterns did you use, and why" and "which SOLID principle does this follow". Rule now: name
each pattern and principle after the code that earned it, with the sentence to say, what it bought,
and where it would be wrong; a table of them ends every unit. Never name one the code does not have.

### T10. A stage that reshapes an earlier stage
Units one to three (2026-10-02) were built stage by stage with no fixed destination. Unit two moved
the links off unit one's entry into a second node class inside each rule; unit three then changed
the rule's interface and rewrote three rules. The learner (2026-10-03): "I want to plan the whole
optimal, interviewer-intuitive solution with all the variants or axes on it, and then design the
prep." Cause: each unit chose its own shapes, so a later need could only be met by changing an
earlier one. Rule now: the destination is fixed and built (`design/final/`, explained in
`design/DESIGN.md`), and the stages are peeled from it (`design/stages/`, `design/STAGES.md`).
**Every unit builds toward `design/final/`: it copies the SHAPE from `design/stages/<its stage>/`,
grows it on the page, and never reshapes an earlier stage.** A later stage may add a class, a
field, a method, or lines inside a method; it may not rename, move, or change the type or
signature of anything an earlier stage shipped. The one exception is recorded and ruled: in stage
2, `Cache.list` becomes `Cache.policy`. A unit never edits `design/`; if the target looks wrong,
it says so under "Wrong or unsure" and builds the target anyway. Check: `stage.sh` warns on every
file that differs from the target, and `node design/tools/reshape.js` counts reshapes.

### T7. A warning left and not reported
Nothing here can fail a unit (ruling 2026-10-02). So a WARN line that is neither cleared nor
written under "Wrong or unsure" in the report is a defect nobody will find.

## Carried from the earlier prep (full entries there)

### 1. Code on a page is not coloured
### 5. A component breaks in the dark theme
### 6. The page scrolls sideways
### 7. Code beside its notes needs sideways scrolling at laptop width
### 8. Fonts fetched from the network while the pages claim to be local
### 9. The code is not given as whole files, and does not follow the learner's reference structure
### 11. A build kept only some of the moves the learner liked in an explanation, and the page read thin
### 12. The round's craft was taught in pieces, one beat per unit
### 17. A summary number that did not survive being counted
### 23. Notes that pointed at lines the file no longer had there
### 28. A device the report claimed and the page did not have
### 29. The fix for a class of error was applied to half the class
### 32. Every stepper prediction was one step early, and only stepping through a page could show it
### 33. A typed number in a program's output, wrong from the day it was typed
### 36. Six section headings said "undefined", across three closed units, past every check and two looks
### 38. A reason copied to a new stage that stopped being true, and three claims no check could read
