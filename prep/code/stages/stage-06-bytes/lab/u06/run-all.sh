#!/usr/bin/env bash
# Compiles and runs every program of unit six's lab, once, each into lab/u06/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the programs count.
#
#   bash lab/u06/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u06
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the five steps, in order: each is the cache as it stood at that step, and its run
$J lab.u06.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u06.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u06.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u06.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u06.steps.s5.Run > $R/s5.txt 2>&1

# step 5's cache is the stage's cache: the two files differ in their package line only
d=$(diff services/Cache.java $L/steps/s5/Cache.java | grep -c '^[<>]')
if [ "$d" = "2" ]; then
  echo "VERDICT: PASS  steps/s5/Cache.java and services/Cache.java differ in $d lines: the package" > $R/s5-is-the-stage.txt
else
  echo "VERDICT: FAIL  step 5's Cache.java and services/Cache.java differ in $d lines" > $R/s5-is-the-stage.txt
fi

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J BytesMain > $R/bytes.txt 2>&1
if [ "$(grep -c 'weight' $R/bytes.txt)" = "6" ] && grep -q 'rejected = 1, told: \[\]' $R/bytes.txt; then
  echo "VERDICT: PASS  BytesMain ran to its end: 6 lines of state, 1 refusal that told nobody" >> $R/bytes.txt
else
  echo "VERDICT: FAIL  BytesMain did not print what the page says" >> $R/bytes.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# the interactions, the weigher that lies, the wrong version, the recording
$J lab.u06.drivers.Interactions > $R/interactions.txt 2>&1
$J lab.u06.drivers.Liar > $R/liar.txt 2>&1
$J lab.u06.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u06.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the ten-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the ten-minute rep's grader on the stage as it stands, with no resize in it:
# where the rep starts. The grader's own last line says FAIL there, which is the
# point, so the recording's verdict is about whether that is what it said. The
# compiler's lines are kept without the temporary folder they name.
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb\.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no resize in the stage the checks do not compile: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no resize" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
