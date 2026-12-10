#!/usr/bin/env bash
# Everything a fresh session needs to open a unit, in ONE command.
#
#   bash prep/start.sh u03
#
# It prints the hashes, where the build is, the rules of this prep, and only the plan rows this
# unit owns. It replaces the reads; anything printed here in summary can still be read in full.
set -u
cd "$(dirname "$0")/.." || exit 1
u="${1:-}"
if [ -z "$u" ]; then echo "usage: bash prep/start.sh u03"; exit 1; fi

line() { printf '%s\n' "----------------------------------------------------------------"; }

line
echo "HASHES — state these three in the first message, before anything else"
line
for f in "$HOME/.claude/skills/lld-prep/SKILL.md" FLOOR.md BRIEF.md; do
  if [ -f "$f" ]; then
    printf '  %-12s %s\n' "$(basename "$f")" "$(sha256sum "$f" | cut -d' ' -f1)"
  else
    printf '  %-12s MISSING — say so in your report\n' "$(basename "$f")"
  fi
done

if [ -f "prep/build/lessons/$u.js" ]; then
  line
  echo "!! $u ALREADY HAS A LESSON — prep/build/lessons/$u.js exists: finished, or a build cut off."
  echo "   STATUS.md (printed below) says which unit is NEXT. If it names a LATER unit and your prompt"
  echo "   told you to BUILD $u, the prompt is stale: do not rebuild it; say so in your reply and stop."
fi

line
echo "WHERE THE BUILD IS"
line
sed -n '/^## Next/,$p' STATUS.md
echo
echo "  last lesson built: $(ls -t prep/build/lessons/u*.js 2>/dev/null | head -1)"
echo "  stages on disk:    $(ls -d prep/code/stages/stage-*/ 2>/dev/null | tr '\n' ' ')"

target=$(awk -F'\t' -v u="$u" '$1==u{print $3}' prep/plan/units.tsv)
if [ -n "$target" ] && [ -d "design/stages/$target" ]; then
  line
  echo "YOUR TARGET — design/stages/$target/ (CORRECTIONS T10): your stage must end as these files"
  line
  (cd "design/stages/$target" && find . -name '*.java' -not -path './out/*' | sed 's|^\./||' | sort | sed 's/^/  /')
  echo
  echo "  What this stage adds, and the lines of the previous stage it rewrites: design/STAGES.md,"
  echo "  the heading \"### $target\". Why each shape is what it is: design/DESIGN.md."
fi

line
echo "THE RULES OF THIS PREP (BRIEF.md has them in full; plan/PLAN.md has the reasons)"
line
cat <<'RULES'
  THE TOWER. One cache. Your stage is the WHOLE previous stage (copy the folder) plus ONE concern.
    Every earlier concern stays on. Your concern is written to hold all of them: it is thread-safe
    from stage 4 on, its exits go through the one funnel from stage 5 on, a refused operation
    changes nothing from stage 6 on. Every concern has a neutral default, so earlier entry files
    print what they printed before.
  BUILD TOWARD THE DESTINATION (ruling 2026-10-03, CORRECTIONS T10). The final solution is built
    and runs: design/final/, explained in design/DESIGN.md. Your stage's TARGET is
    design/stages/<your stage>/ (listed below). Read the target's files before you write. Copy the
    SHAPE from it: the same classes, fields, methods and signatures. GROW it on the page. NEVER
    reshape an earlier stage: you may add a class, a field, a method, or lines inside a method;
    you may not rename, move, or change the type or signature of anything an earlier stage has.
    Never edit anything under design/. stage.sh warns on every file that differs from the target.
  GROW IT, NEVER SHOW IT FINISHED FIRST (ruling 2026-10-03, CORRECTIONS T8). Start from the simplest
    version that runs (here: the previous stage as it stands). For each new piece: a run that shows
    what the current code cannot do, then the ONE piece that fixes it, named at that moment, then the
    run again. A method, field or class appears at the step that needs it. The finished files come
    LAST, as the result. Then force each interaction in your plan row the same way. Links to the
    earlier prep add depth; they never replace the derivation on this page. The timed rebuild
    follows the same path.
  NAME THE PATTERN AND THE PRINCIPLE, AFTER IT IS EARNED (ruling 2026-10-03, CORRECTIONS T9).
    When a step produces a known design pattern or obeys a design principle, the page says so by its
    interview name, AFTER the code that earned it, never before: what it is called, the one sentence
    you would say to an interviewer, what it bought here (a diff or a count from this stage), and one
    place it would be the WRONG choice. Patterns to expect: Strategy (the eviction rule), Factory
    (a rule by name), Builder, Decorator / wrapper, Observer (listeners), Template Method, Iterator,
    Command (undo, the command loop), Memento / snapshot, Proxy (loading), Singleton and why not.
    Principles: single responsibility, open/closed, Liskov, interface segregation, dependency
    inversion, composition over inheritance, encapsulation, tell-don't-ask, YAGNI. Each unit ends
    with a small "patterns and principles in this stage" table (name, where in the code, the line to
    say). A name with no code behind it is not written.
  FRESH CODE. You may read the earlier prep's page and stage for a concept. Copy no code from it.
  SMALL Main.java. Main holds the numbered requirements, the out-of-scope line, the ledger (one
    line per class; say which stage added it) and the CORE demo only. Your concern gets ONE entry
    file at the stage root (the name is in PLAN.md section 7). Do not reprint earlier demos.
  THE SHEET AND THE ORACLE. lab/oracle/Invariants.java and lab/oracle/RandomOps.java are carried
    from the previous stage and GROWN: add your invariants (combos.tsv row below) and your new
    operations. RandomOps ends in one line: "VERDICT: PASS ..." or "VERDICT: FAIL ...".
  THE REPS. A rebuild rep from the previous stage (from EMPTY in unit 1), and the timed
    "absorb it" rep named in your combos.tsv row. Each has a grader.
  NO VERIFY, NOTHING BLOCKS (learner ruling 2026-10-02). There is no verify.sh. Do not write one.
    Do not write planted-defect or evasion trials for checks. Do not wait for, look for, or stop
    any other process. Run NOTHING in the background.
  NO SPLITTING, NO RENUMBERING. Build your whole row as one unit, however long.
  ONE MAIN SESSION. No agents, no subagents. Everything stays local. No git commit.
RULES

line
echo "WHAT YOU RUN — three commands, each once at the end (unit.sh as often as you like while writing)"
line
cat <<'RUN'
  bash prep/stage.sh <your stage>   compile + run Main, every entry file, the oracle, your lab
                                    runner; records the diff. Seconds. Prints WARN lines.
  bash prep/unit.sh uNN             rebuild the pages; page checks print WARN lines. ~1.5 s.
  bash prep/look.sh                 a real browser over every page at 1280/1440/1920, both themes.

  None of these can fail your unit. A WARN you can clear, clear. A WARN you leave goes into your
  report section under "Wrong or unsure", with one line on why. So does any run that surprised
  you and anything you could not finish. That list is how the learner finds defects.

  Edit files with the Edit and Write tools, never with a shell heredoc: a heredoc here halves
  backslashes and has corrupted files. Batch independent commands into one message.
RUN

line
echo "LINKS TO THE EARLIER PREP — every mention of it on a page is a link, written with c3()"
line
cat <<'LINKS'
  c3('u35', 'tiers', 'the two-tier cache')      -> ../../cache3/prep/u35.html#tiers
  c3file('stage-30-tiers/services/TieredCache.java', 'TieredCache')
  Never write "cache3", a cache3 unit number or one of its stage names as plain words on a page,
  and never hand-type the link. The page check cache3Links warns on a missing file, a missing
  section id, a plain-text mention and an absolute link.
  The pages this unit should link, with their section ids (use these exact ids):
LINKS
for c in $(awk -F'\t' -v u="$u" '$1==u{print $2}' prep/plan/links.tsv 2>/dev/null); do
  f="../cache3/prep/$c.html"
  if [ -f "$f" ]; then
    title=$(grep -o '<h1[^>]*>[^<]*' "$f" | head -1 | sed 's/<h1[^>]*>//')
    ids=$(grep -o '<section id="[^"]*"' "$f" | sed 's/<section id="//; s/"//' | paste -sd' ' -)
    printf '    %s  %s\n          %s\n' "$c" "$title" "$ids"
  else
    printf '    %s  (no such page in the earlier prep)\n' "$c"
  fi
done

line
echo "THIS UNIT'S ROWS — pulled from the plan tables, so you need not read them whole"
line
for t in units capabilities values failures seams standing combos; do
  hits=$(awk -v u="$u" -F'\t' 'NR==1{next} {for(i=1;i<=NF;i++) if ($i ~ u) {print; next}}' \
    "prep/plan/$t.tsv" 2>/dev/null)
  if [ -n "$hits" ]; then
    echo
    echo "  == $t.tsv =="
    head -1 "prep/plan/$t.tsv" | sed 's/^/     /'
    printf '%s\n' "$hits" | sed 's/^/     /'
  fi
done
echo
echo "  The section of plan/PLAN.md that holds this unit's row in full (interactions, evidence):"
grep -n "^| $u |" plan/PLAN.md | cut -c1-60 | sed 's/^/     PLAN.md:/'
echo "  Every section on your page carries data-covers with ids from the rows above (V.., F.., K.., S..)."

line
echo "CORRECTIONS — every one must be avoided, and answered for in the report"
line
grep -n '^### ' CORRECTIONS.md | sed 's/^\([0-9]*\):### /  CORRECTIONS.md:\1  /'

line
echo "OPEN QUESTIONS that touch this unit"
line
grep -n "$u" prep/plan/UNCLEAR.md | sed 's/^/  UNCLEAR.md:/' || echo "  none"

line
echo "WHAT EVERY SECTION MUST CARRY (two page checks warn on these)"
line
cat <<'CARRY'
  say(text, { from: 'measured', stage: S, run: FILE })      a number this build produced
  say(text, { from: 'sourced', source: 'research/DELTA.md' }) what the research says
  say(text, { from: 'kit practice' })                        how this preparation puts it

  run({ stage: S, file: RUN, by: 'lab/u03/drivers/Demo.java' })
  stepper({ tracks: [{ label, stage, rec, by: 'lab/u03/drivers/Trace.java' }] })

  A sentence carrying a measurement is 'measured' and names its run. A quoted recording names
  its program. Nothing that exists in a file is retyped onto a page.
  Code on a page: files in the order a person types them; a file the stage ADDS shown whole; a
  file it CHANGES shown whole with its changed lines marked from DIFF.json (diffBench does it).
  Explanations sit beside the code they explain, as notes on its lines; never a list of line
  numbers away from the file.
  The DSL is prep/build/dsl.js; the page system is the earlier prep's, so its lessons
  (D:/LLD-trial/cache3/prep/build/lessons/uNN.js) show every component in use. Read ONE section
  of one of them for the mechanics only. No unit is a style template.
CARRY

line
echo "THE EVIDENCE — query it, never read it whole"
line
cat <<'CORPUS'
  research/DELTA.md             the 505 new bank rows, the full briefs clause by clause (read the
                                part your plan row cites)
  research/delta-rows.tsv       the rows themselves (500KB): grep it, do not read it
  plan/ANNEX-BRIEFS.md          every brief line and the unit that answers it
  The bank itself and the earlier prep's research are NOT to be read.
CORPUS

line
node prep/overview.js 2>/dev/null || echo "  (overview unavailable until a page is built)"
line
if [ "${SPINE_PARALLEL:-}" = 1 ]; then
  echo "PARALLEL MODE — other units are being built at the same time (prep/chain-par.js)"
  line
  echo "  Your report goes to prep/reports/$u.md, headed  ## Unit <number in words>  (not prep/REPORT.md)."
  echo "  Do NOT edit prep/REPORT.md, prep/plan/units.tsv, STATUS.md or NEXT-SESSION.md, and advance no"
  echo "  handoff: the session that started the chains merges them. Start from design/stages/<previous>,"
  echo "  never from prep/code/stages/<previous>. Your prompt has the rest; where this script says"
  echo "  otherwise below, the prompt wins."
  line
fi
echo "THE REPORT — append to prep/REPORT.md a section headed exactly:  ## Unit <number in words>"
line
cat <<'REPORT'
  In it: what was built (stage, files added and changed with the diff's counts); the minutes the
  page states (and correct this unit's row in prep/plan/units.tsv); what stage.sh, unit.sh and
  look.sh printed in their SUMMARY lines; and the list "Wrong or unsure".
  Then advance the handoff: STATUS.md "## Next" names the next unit in study order, and
  NEXT-SESSION.md's prompt block (between the two --- lines) says  bash prep/start.sh <next>.
  Study order: u01..u13, u21, u22, u23, u14, u15, u16, u17, u18, u19, u24.   (u20 was cut.)
REPORT
