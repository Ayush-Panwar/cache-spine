#!/usr/bin/env bash
# Compiles and runs every program of unit five's lab, once, each into lab/u05/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: where two threads
# are involved the order is forced with latches, and the programs count.
#
#   bash lab/u05/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u05
R=$L/runs
O=$L/out
D=../../../../design/stages
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" $(ls *Main.java) \
  $(find models services strategies lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the eight steps, each a program in its own package with the cache as it stood then
$J lab.u05.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u05.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u05.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u05.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u05.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u05.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u05.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u05.steps.s8.Run > $R/s8.txt 2>&1

# step 8 is the product: its two files against services/, the package line aside
{
  same=0
  for f in Cache CacheBuilder; do
    if diff <(sed 1d $L/steps/s8/$f.java) <(sed 1d services/$f.java) > /dev/null; then
      echo "  steps/s8/$f.java = services/$f.java, the package line aside"
      same=$((same + 1))
    else
      echo "  steps/s8/$f.java and services/$f.java differ"
    fi
  done
  if [ "$same" = "2" ]; then
    echo "VERDICT: PASS  the 2 files of step 8 are the stage's own, the package line aside"
  else
    echo "VERDICT: FAIL  step 8 is not what the stage holds"
  fi
} > $R/same.txt 2>&1

# the product: Main against what stage 1's Main printed; the three entry files of the
# earlier concerns against what they printed in the stage before; this concern's own
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt $D/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
{
  kept=0
  for name in RulesMain ExpiryMain ThreadsMain; do
    $J $name > $O/$name.txt 2>&1
    if cmp -s $O/$name.txt $D/stage-04-threads/lab/entries/$name.txt; then
      echo "  $name: the $(grep -c . $O/$name.txt) lines it printed in the stage before, byte for byte"
      kept=$((kept + 1))
    else
      echo "  $name: prints something else than in the stage before"
    fi
  done
  if [ "$kept" = "3" ]; then
    echo "VERDICT: PASS  3 of 3 earlier entry files print what they printed before this stage"
  else
    echo "VERDICT: FAIL  $kept of 3 earlier entry files print what they printed before"
  fi
} > $R/tower.txt 2>&1
$J ExitsMain > $R/exits.txt 2>&1
if [ "$(grep -c 'EVICTED\|REPLACED\|REMOVED\|EXPIRED\|CLEARED' $R/exits.txt)" = "7" ] \
  && grep -q 'failures counted: 1' $R/exits.txt; then
  echo "VERDICT: PASS  ExitsMain ran to its end: five causes, the counters, two awkward listeners" >> $R/exits.txt
else
  echo "VERDICT: FAIL  ExitsMain did not print what the page says" >> $R/exits.txt
fi

$J lab.oracle.RandomOps > $R/oracle.txt 2>&1
$J lab.u05.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u05.drivers.Unread > $R/unread.txt 2>&1
$J lab.u05.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# files, the ten-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the ten-minute rep's grader on the stage as it stands, with no GhostKeys in it:
# where the rep starts. The grader's own last line says FAIL there, which is the
# point, so the recording's verdict is about whether that is what it said.
bash $L/drill/absorb.sh . 2>&1 | sed 's/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no GhostKeys in the stage the grader refuses it: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no GhostKeys" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
