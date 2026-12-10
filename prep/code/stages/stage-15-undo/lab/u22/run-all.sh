#!/usr/bin/env bash
# Compiles and runs every program of unit twenty-two's lab, once, each into
# lab/u22/runs/. Every recording ends in a VERDICT line. Nothing here is timed: the
# programs count.
#
#   bash lab/u22/run-all.sh        (from anywhere; it moves to the stage root itself)
#
# The step files (steps/s1 to s6) were made by lab/u22/make-copies.js, and the
# reference answer of the fifteen-minute rep by lab/u22/make-reference.js. Neither is
# run here.
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u22
R=$L/runs
O=$L/out
P=../../../../design/stages/stage-14-transact
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the seven steps, in order
$J lab.u22.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u22.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u22.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u22.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u22.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u22.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u22.steps.s7.Run > $R/s7.txt 2>&1

# step 1's five files are unit twenty-one's, from the fixed destination: each differs
# from its original in the package line only (2 lines of a diff)
bad=0; n=0
for f in services/Cache services/CacheBuilder services/Session services/CommandLoop models/Write; do
  d=$(diff $P/$f.java $L/steps/s1/$(basename $f).java | grep -c '^[<>]')
  n=$((n + 1)); [ "$d" = "2" ] || bad=$((bad + 1))
done
# and the last step before the stage's own session, step 6, is the stage's Session
# without its two refusals: the lines that differ are counted, not typed
d6=$(diff $L/steps/s6/Session.java services/Session.java | grep -c '^[<>]')
c5=$(diff $L/steps/s5/WriteCommand.java services/WriteCommand.java | grep -c '^[<>]')
if [ "$bad" = "0" ]; then
  echo "VERDICT: PASS  $n step-1 files are unit twenty-one's but for the package line" > $R/steps-are-the-stage.txt
else
  echo "VERDICT: FAIL  $bad of step 1's files differ from unit twenty-one's in more than the package line" > $R/steps-are-the-stage.txt
fi
{ echo "step 5's WriteCommand against the stage's: $c5 diff lines"
  echo "step 6's Session against the stage's: $d6 diff lines"
  cat $R/steps-are-the-stage.txt; } > $R/steps.tmp && mv $R/steps.tmp $R/steps-are-the-stage.txt

# the product: Main against what stage 1's Main printed, the concern's own entry file,
# the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J UndoMain > $R/undo.txt 2>&1
if [ "$(grep -c '^  conflict on ' $R/undo.txt)" = "2" ] \
   && grep -q 'redo -> false   x = 3' $R/undo.txt \
   && [ "$(grep -c '^[a-z]' $R/undo.txt)" = "8" ]; then
  echo "VERDICT: PASS  UndoMain: 8 headings, 2 undos refused for a conflict, 1 redo with nothing to redo" >> $R/undo.txt
else
  echo "VERDICT: FAIL  UndoMain did not print what the page says" >> $R/undo.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# every earlier entry file, on this stage, against what it printed in unit twenty-one's
same=0; differ=0
for old in $P/lab/entries/*Main.txt; do
  name=$(basename "$old" .txt)
  [ "$name" = "Main" ] && continue
  if $J "$name" 2>&1 | cmp -s - "$old"; then same=$((same + 1)); else differ=$((differ + 1)); echo "  $name prints something else here" ; fi
done > $R/tower.txt
echo "the earlier entry files, run on this stage: $same print what they printed before, $differ differ" >> $R/tower.txt
if [ "$differ" = "0" ] && [ "$same" = "13" ]; then
  echo "VERDICT: PASS  $same of $same earlier entry files print, byte for byte, what they printed before" >> $R/tower.txt
else
  echo "VERDICT: FAIL  $differ earlier entry files changed their output ($same did not)" >> $R/tower.txt
fi

# undo and redo against every earlier concern; the wrong version; the recording the
# stepper reads
$J lab.u22.drivers.Interactions expiry > $R/x-expiry.txt 2>&1
$J lab.u22.drivers.Interactions transact > $R/x-transact.txt 2>&1
$J lab.u22.drivers.Interactions other > $R/x-other.txt 2>&1
$J lab.u22.drivers.Interactions evicted > $R/x-evicted.txt 2>&1
$J lab.u22.drivers.Interactions exits > $R/x-exits.txt 2>&1
$J lab.u22.drivers.Interactions threads > $R/x-threads.txt 2>&1
$J lab.u22.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u22.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the fifteen-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# the rebuild's grader on where the rebuild starts: unit twenty-one's stage. Its own
# last line says FAIL there, which is the point; this recording's verdict is about
# whether that is what it said. The compiler's lines are kept without the temporary
# folder.
bash $L/drill/grade.sh $P 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Grade\.java/Grade.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/grade-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/grade-before.txt; then
  echo "VERDICT: PASS  unit twenty-one's stage does not compile against the checks: no undo, no redo" >> $R/grade-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse unit twenty-one's stage" >> $R/grade-before.txt
fi
# and the fifteen-minute rep's grader on this stage as it stands
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb\.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no getAsOf in the cache the checks do not compile: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a cache that has no getAsOf" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
