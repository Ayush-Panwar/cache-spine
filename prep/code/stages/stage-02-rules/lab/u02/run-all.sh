#!/usr/bin/env bash
# Compiles and runs every program of unit two's lab, once, each into lab/u02/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the programs count.
#
#   bash lab/u02/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u02
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" Main.java RulesMain.java \
  $(find models services strategies lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java' -not -path '*/s3need/*') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# The verdict of a step that javac must refuse. $1 the recording of what javac said,
# $2 the text it must hold, $3 how many times.
refused() {
  local got
  got=$(grep -c -F "$2" "$1")
  if [ "$got" = "$3" ]; then
    echo "VERDICT: PASS  javac refused it, $got times over: $2" >> "$1"
  else
    echo "VERDICT: FAIL  javac said \"$2\" $got times, the page says $3" >> "$1"
  fi
}

$J lab.u02.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u02.steps.s2.Run > $R/s2.txt 2>&1

# step 3, the need: a caller hands step 2's cache a rule. It takes only a capacity.
# lab.u02.steps.s3need.Use, compiled against step 2 -> need-s3.txt
(cd $L/steps/s3need && javac -nowarn -d ../../out/need3 -cp ../../out Use.java) \
  > $R/need-s3.txt 2>&1
refused $R/need-s3.txt 'cannot be applied to given types' 1
$J lab.u02.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u02.steps.s4.Run > $R/s4.txt 2>&1

# step 5, the need: the rule compiled against UNIT ONE's Node and NodeList (the
# source of stage-01-core is put ahead of this stage's classes).
# lab.u02.steps.s5.LfuPolicy, compiled against unit one's models -> need-s5.txt
(cd $L/steps/s5 && javac -nowarn -d ../../out/need5 -cp ../../out \
  -sourcepath ../../../../../stage-01-core -Xprefer:source LfuPolicy.java) \
  > $R/need-s5.txt 2>&1
refused $R/need-s5.txt 'error: cannot find symbol' 7
$J lab.u02.steps.s5.Run > $R/s5.txt 2>&1

# step 6, the need: the same, for the bit and the length of the ring.
# lab.u02.steps.s6.ClockPolicy, compiled against unit one's models -> need-s6.txt
(cd $L/steps/s6 && javac -nowarn -d ../../out/need6 -cp ../../out \
  -sourcepath ../../../../../stage-01-core -Xprefer:source ClockPolicy.java) \
  > $R/need-s6.txt 2>&1
refused $R/need-s6.txt 'error: cannot find symbol' 5
$J lab.u02.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u02.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u02.steps.s8.Run > $R/s8.txt 2>&1

# the product: Main against what stage 1's Main printed, the concern's own entry
# file, the oracle, the wrong version, the four rules on one sequence, the recordings
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J RulesMain > $R/rules.txt 2>&1
if [ "$(grep -c 'evicted' $R/rules.txt)" = "4" ] && grep -q 'refused: no eviction rule named NEWEST' $R/rules.txt; then
  echo "VERDICT: PASS  RulesMain ran to its end: 4 rules, 1 refusal, 1 switch" >> $R/rules.txt
else
  echo "VERDICT: FAIL  RulesMain did not print what the page says" >> $R/rules.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1
$J lab.u02.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u02.drivers.Compare > $R/compare.txt 2>&1
$J lab.u02.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the ten-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the ten-minute rep's grader on the stage as it stands, with no MRU in it: where
# the rep starts. The grader's own last line says FAIL there, which is the point, so
# the recording's verdict is about whether that is what it said.
bash $L/drill/absorb.sh . 2>&1 | sed 's/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  0 of 6' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no MRU in the stage the grader passes 0 of 6: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no MRU" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
