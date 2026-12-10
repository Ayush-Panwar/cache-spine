#!/usr/bin/env bash
# Compiles and runs every program of unit twenty-one's lab, once, each into
# lab/u21/runs/. Every recording ends in a VERDICT line. Nothing here is timed: the
# programs count.
#
#   bash lab/u21/run-all.sh        (from anywhere; it moves to the stage root itself)
#
# The step copies of the cache (steps/s1, s3, s4, s5) were made from unit thirteen's
# files by lab/u21/make-copies.js, and the reference answer of the fifteen-minute rep
# by lab/u21/make-reference.js. Neither is run here.
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u21
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the eight steps, in order: each is the code as it stood at that step, and its run
$J lab.u21.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u21.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u21.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u21.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u21.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u21.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u21.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u21.steps.s8.Run > $R/s8.txt 2>&1

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J TransactMain > $R/transact.txt 2>&1
if [ "$(grep -c 'conflict on' $R/transact.txt)" = "2" ] && grep -q 'COMMIT     ERR no transaction' $R/transact.txt; then
  echo "VERDICT: PASS  TransactMain ran to its end: 2 conflicts, $(grep -c '^[a-z]' $R/transact.txt) headings" >> $R/transact.txt
else
  echo "VERDICT: FAIL  TransactMain did not print what the page says" >> $R/transact.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# each meeting with an earlier concern, forced, one recording each
$J lab.u21.drivers.Interactions expiry > $R/x-expiry.txt 2>&1
$J lab.u21.drivers.Interactions expired > $R/x-expired.txt 2>&1
$J lab.u21.drivers.Interactions threads > $R/x-threads.txt 2>&1
$J lab.u21.drivers.Interactions sweeper > $R/x-sweeper.txt 2>&1
$J lab.u21.drivers.Interactions exits > $R/x-exits.txt 2>&1
$J lab.u21.drivers.Interactions evicted > $R/x-evicted.txt 2>&1
$J lab.u21.drivers.Interactions bounded > $R/x-bounded.txt 2>&1
# the wrong version beside the stage's, and the recordings the stepper reads
$J lab.u21.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u21.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the fifteen-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the fifteen-minute rep's grader on the stage as it stands, with no index in it:
# where the rep starts. The grader's own last line says FAIL there, which is the
# point, so the recording's verdict is about whether that is what it said. The
# compiler's lines are kept without the temporary folder they name.
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb\.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no index in the stage the checks do not compile: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no index" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
