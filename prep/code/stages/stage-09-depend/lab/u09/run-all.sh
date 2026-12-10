#!/usr/bin/env bash
# Compiles and runs every program of unit nine's lab, once, each into lab/u09/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the programs count.
#
#   bash lab/u09/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u09
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the eight steps, in order: each is the cache as it stood at that step, and its run
$J lab.u09.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u09.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u09.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u09.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u09.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u09.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u09.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u09.steps.s8.Run > $R/s8.txt 2>&1

# step 8's cache is the stage's cache: the two files differ in their package line only
d=$(diff services/Cache.java $L/steps/s8/Cache.java | grep -c '^[<>]')
b=$(diff services/CacheBuilder.java $L/steps/s8/CacheBuilder.java | grep -c '^[<>]')
{
  echo "Cache.java, the stage against step 8: $d lines differ (the package line, old and new)"
  echo "CacheBuilder.java, the stage against step 8: $b lines differ"
  if [ "$d" = "2" ] && [ "$b" = "2" ]; then
    echo "VERDICT: PASS  step 8's Cache and CacheBuilder differ from the stage's in the package line only"
  else
    echo "VERDICT: FAIL  step 8's files are not the stage's files"
  fi
} > $R/s8-is-the-stage.txt

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J DependMain > $R/depend.txt 2>&1
if [ "$(grep -c 'refused: ' $R/depend.txt)" = "2" ] && grep -q 'recomputed in order \[total, invoice\]   total = 218, invoice = 228' $R/depend.txt; then
  echo "VERDICT: PASS  DependMain: 2 edges refused, 2 entries recomputed, total before invoice" >> $R/depend.txt
else
  echo "VERDICT: FAIL  DependMain did not print what the page says" >> $R/depend.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# the interactions, the wrong version, the order on a bigger graph, the recording
$J lab.u09.drivers.Interactions > $R/interactions.txt 2>&1
$J lab.u09.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u09.drivers.Orders > $R/orders.txt 2>&1
$J lab.u09.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the ten-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the ten-minute rep's grader on the stage as it stands, with no order for a set
# of keys in it: where the rep starts. The grader's own last line says FAIL there,
# which is the point, so the recording's verdict is about whether that is what it
# said. The compiler's lines are kept without the temporary folder they name.
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' | fold -s -w 94 > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  the stage has no order for a set of keys: the checks do not compile" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no order for a set of keys" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
