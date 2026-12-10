#!/usr/bin/env bash
# Compiles and runs every program of unit twenty-three's lab, once, each into
# lab/u23/runs/. Every recording ends in a VERDICT line. Nothing here is timed: the
# programs count records, or compare a rebuilt store with the one that died.
#
#   bash lab/u23/run-all.sh        (from anywhere; it moves to the stage root itself)
#
# The step copies (steps/s3 to s7, each step's Open.java, wrong/InPlaceJournal.java)
# were made by lab/u23/make-copies.js, and the reference answer of the fifteen-minute
# rep by lab/u23/make-reference.js. Neither is run here.
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u23
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the eight steps, in order: each run shows the step before failing, then this step
$J lab.u23.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u23.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u23.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u23.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u23.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u23.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u23.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u23.steps.s8.Run > $R/s8.txt 2>&1

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J DurableMain > $R/durable.txt 2>&1
if [ "$(grep -c '^[a-zS]' $R/durable.txt)" = "8" ] && grep -q 'this cache was built without a journal' $R/durable.txt; then
  echo "VERDICT: PASS  DurableMain ran to its end: $(grep -c '^[a-zS]' $R/durable.txt) headings" >> $R/durable.txt
else
  echo "VERDICT: FAIL  DurableMain did not print what the page says" >> $R/durable.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# the log against each earlier concern, forced, one recording each
$J lab.u23.drivers.Interactions txn > $R/x-txn.txt 2>&1
$J lab.u23.drivers.Interactions ttl > $R/x-ttl.txt 2>&1
$J lab.u23.drivers.Interactions threads > $R/x-threads.txt 2>&1
$J lab.u23.drivers.Interactions undo > $R/x-undo.txt 2>&1
$J lab.u23.drivers.Interactions crash > $R/x-crash.txt 2>&1
$J lab.u23.drivers.Interactions twice > $R/x-twice.txt 2>&1
$J lab.u23.drivers.Interactions visible > $R/x-visible.txt 2>&1
$J lab.u23.drivers.Interactions limit > $R/x-limit.txt 2>&1
# the wrong snapshot beside the stage's, and the recording the stepper reads
$J lab.u23.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u23.drivers.Trace $R/trace.json > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the fifteen-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the fifteen-minute rep's grader on the stage as it stands, where SAVE holds the
# lock for the whole snapshot: where the rep starts. The grader's own last line says
# FAIL there, which is the point, so the recording's verdict is about whether that is
# what it said.
bash $L/drill/absorb.sh . 2>&1 | sed 's/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  after 3 checks: a put during the snapshot' $R/absorb-before.txt; then
  echo "VERDICT: PASS  the stage as it stands makes the writer wait: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a SAVE that holds the lock" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
