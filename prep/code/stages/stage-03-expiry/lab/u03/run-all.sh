#!/usr/bin/env bash
# Compiles and runs every program of unit three's lab, once, each into lab/u03/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the clock the cache
# reads is moved by hand, and the programs count.
#
#   bash lab/u03/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u03
R=$L/runs
O=$L/out
# the stage before this one, and the first, as the fixed destination holds them
D=../../../../design/stages
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" Main.java RulesMain.java ExpiryMain.java \
  $(find models services strategies lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java' -not -path '*/s1need/*') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# step 1, the need: a caller gives an entry a time to live. Compiled against the
# source of unit two's stage, whose put takes two arguments.
# lab.u03.steps.s1need.Use, compiled against unit two -> need-s1.txt
(cd $L/steps/s1need && javac -nowarn -d ../../out/need1 -cp ../../out/none \
  -sourcepath ../../../../$D/stage-02-rules Use.java) > $R/need-s1.txt 2>&1
got=$(grep -c -F 'cannot be applied to given types' $R/need-s1.txt)
if [ "$got" = "1" ]; then
  echo "VERDICT: PASS  javac refused it: unit two's put takes a key and a value, not a time" >> $R/need-s1.txt
else
  echo "VERDICT: FAIL  javac did not refuse the three-argument put the way the page says" >> $R/need-s1.txt
fi

$J lab.u03.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u03.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u03.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u03.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u03.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u03.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u03.steps.s7.Run > $R/s7.txt 2>&1

# step 7's cache and builder are the product's, in another package: the same lines
# but for the package line. This runner writes the verdict itself:
# lab.u03.run-all.sh -> s7-same.txt
if diff <(grep -v '^package ' $L/steps/s7/Cache.java) <(grep -v '^package ' services/Cache.java) > /dev/null \
  && diff <(grep -v '^package ' $L/steps/s7/CacheBuilder.java) <(grep -v '^package ' services/CacheBuilder.java) > /dev/null; then
  echo "VERDICT: PASS  step 7's two files ($(grep -c '' services/Cache.java) and $(grep -c '' services/CacheBuilder.java) lines) are the product's but for the package line" > $R/s7-same.txt
else
  echo "VERDICT: FAIL  step 7's files are not the product's" > $R/s7-same.txt
fi

# the product: Main against what stage 1's Main printed, RulesMain against what it
# printed in stage 2, this concern's entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt $D/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J RulesMain > $R/rules.txt 2>&1
if cmp -s $R/rules.txt $D/stage-02-rules/lab/entries/RulesMain.txt; then
  echo "VERDICT: PASS  RulesMain prints, byte for byte, the $(grep -c . $R/rules.txt) lines it printed in stage 2" >> $R/rules.txt
else
  echo "VERDICT: FAIL  RulesMain prints something else than in stage 2" >> $R/rules.txt
fi
$J ExpiryMain > $R/expiry.txt 2>&1
if [ "$(grep -c -- '-> null' $R/expiry.txt)" = "2" ] && grep -q 'swept 1, size after 2' $R/expiry.txt \
  && grep -q 'a million ticks later: get p -> 1' $R/expiry.txt; then
  echo "VERDICT: PASS  ExpiryMain ran to its end: 2 expired reads, 1 swept, 1 that never expires" >> $R/expiry.txt
else
  echo "VERDICT: FAIL  ExpiryMain did not print what the page says" >> $R/expiry.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

$J lab.u03.drivers.Interactions > $R/interactions.txt 2>&1
$J lab.u03.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u03.drivers.NeverReturned > $R/never-returned.txt 2>&1
$J lab.u03.drivers.Trace > $R/trace.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the ten-minute rep on the same files with drill/reference laid over
# lab.u03.drill.grade.sh -> grade-reference.txt
# lab.u03.drill.absorb.sh -> absorb-reference.txt, and below -> absorb-before.txt
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the ten-minute rep's grader on the stage as it stands, with no getAverage in
# it: where the rep starts. The grader's own last line says FAIL there, which is the
# point, so the recording's verdict is about whether that is what it said.
bash $L/drill/absorb.sh . 2>&1 | grep -v '^ *\^' | sed 's/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no getAverage in the stage the grader refuses it: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no getAverage" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
