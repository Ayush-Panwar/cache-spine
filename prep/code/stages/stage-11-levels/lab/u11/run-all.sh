#!/usr/bin/env bash
# Compiles and runs every program of unit eleven's lab, once, each into lab/u11/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the programs count,
# and the three that use threads hold them at a gate and wait for a thread state.
#
#   bash lab/u11/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u11
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the fourteen steps, in order: each is the levels as they stood at that step, and its run
$J lab.u11.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u11.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u11.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u11.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u11.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u11.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u11.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u11.steps.s8.Run > $R/s8.txt 2>&1
$J lab.u11.steps.s9.Run > $R/s9.txt 2>&1
$J lab.u11.steps.s10.Run > $R/s10.txt 2>&1
$J lab.u11.steps.s11.Run > $R/s11.txt 2>&1
$J lab.u11.steps.s12.Run > $R/s12.txt 2>&1
$J lab.u11.steps.s13.Run > $R/s13.txt 2>&1
$J lab.u11.steps.s14.Run > $R/s14.txt 2>&1

# step 14's LeveledCache is the stage's: the package line, and the two imports a class
# outside the services package needs
d=$(diff services/LeveledCache.java $L/steps/s14/LeveledCache.java | grep -c '^[<>]')
{
  echo "LeveledCache.java, the stage against step 14: $d lines differ"
  echo "  (the package line, old and new, and two import lines)"
  if [ "$d" = "4" ]; then
    echo "VERDICT: PASS  step 14's LeveledCache is the stage's, in another package"
  else
    echo "VERDICT: FAIL  step 14's LeveledCache is not the stage's file"
  fi
} > $R/s14-is-the-stage.txt

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J LevelsMain | fold -s -w 94 > $R/levels.txt 2>&1
if grep -q 'time 63' $R/levels.txt && grep -q 'told to the outside: \[EVICTED b=B\]' $R/levels.txt \
  && [ "$(grep -c '^  L[123]  ' $R/levels.txt)" = "3" ]; then
  echo "VERDICT: PASS  LevelsMain: a get that cost 63, 1 eviction told, 3 levels reported" >> $R/levels.txt
else
  echo "VERDICT: FAIL  LevelsMain did not print what the page says" >> $R/levels.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# the meetings, the wrong version, the recording
$J lab.u11.drivers.Interactions > $R/interactions.txt 2>&1
$J lab.u11.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u11.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the fifteen-minute rep on the same files with drill/reference laid over
node $L/drill/make-reference.js > /dev/null
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the fifteen-minute rep's grader on the stage as it stands, with neither method
# in it: where the rep starts. The grader's own last line says FAIL there, which is
# the point, so the recording's verdict is about whether that is what it said.
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' | fold -s -w 94 > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  the stage has no grow and no shrink: the checks do not compile" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no grow and no shrink" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
