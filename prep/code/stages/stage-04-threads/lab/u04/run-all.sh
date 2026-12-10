#!/usr/bin/env bash
# Compiles and runs every program of unit four's lab, once, each into lab/u04/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed and nothing is raced
# and hoped for: a thread is stopped at a named call (lab/u04/steps/Gate.java), the
# other thread is run, and what happened is counted.
#
#   bash lab/u04/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u04
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" Main.java ThreadsMain.java \
  $(find models services strategies lab/oracle -name '*.java') \
  $(find $L/steps $L/wrong $L/branch $L/drivers -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the five steps: what the cache of the step before cannot do, then the step
$J lab.u04.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u04.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u04.steps.s2.Need > $R/need-s3.txt 2>&1
$J lab.u04.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u04.steps.s3.Need > $R/need-s4.txt 2>&1
$J lab.u04.wrong.underlock.Run > $R/wrong-underlock.txt 2>&1
$J lab.u04.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u04.steps.s4.Need > $R/need-s5.txt 2>&1
$J lab.u04.steps.s5.Run > $R/s5.txt 2>&1

# the interactions of the plan row, each forced
$J lab.u04.wrong.sweep.Run > $R/wrong-sweep.txt 2>&1
$J lab.u04.drivers.Reads > $R/reads.txt 2>&1
$J lab.u04.wrong.rw.Run > $R/wrong-rw.txt 2>&1
$J lab.u04.branch.Run > $R/branch.txt 2>&1
$J lab.u04.drivers.Trace > $R/trace.txt 2>&1

# the product: Main against what stage 1's Main printed, the concern's own entry
# file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J ThreadsMain > $R/threads.txt 2>&1
if [ "$(grep -c ': yes$' $R/threads.txt)" = "2" ] && grep -q 'stored their value: 1$' $R/threads.txt \
   && grep -q 'the counter: 16000$' $R/threads.txt && ! grep -q 'NO$' $R/threads.txt; then
  echo "VERDICT: PASS  ThreadsMain: sound after 8 threads; 1 of 8 stored; 16000 of 16000 kept; 50 swept" >> $R/threads.txt
else
  echo "VERDICT: FAIL  ThreadsMain did not print what the page says" >> $R/threads.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the ten-minute rep on the same files with drill/reference laid over
if [ -f $L/drill/grade.sh ]; then
  bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
  bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
  # and the ten-minute rep's grader on the stage as it stands, with no getRandom in
  # it: where the rep starts. The grader's own last line says FAIL there, which is
  # the point, so the recording's verdict is about whether that is what it said.
  bash $L/drill/absorb.sh . 2>&1 | sed 's/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
  if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
    echo "VERDICT: PASS  with no getRandom in the stage the checks do not compile: the rep starts here" >> $R/absorb-before.txt
  else
    echo "VERDICT: FAIL  the grader did not refuse a stage that has no getRandom" >> $R/absorb-before.txt
  fi
fi

tail -q -n 1 $R/*.txt
