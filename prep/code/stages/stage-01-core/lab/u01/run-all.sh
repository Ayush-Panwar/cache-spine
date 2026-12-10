#!/usr/bin/env bash
# Compiles and runs every program of unit one's lab, once, each into lab/u01/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the programs count.
#
#   bash lab/u01/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u01
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" Main.java $(find models services lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java' -not -path '*/s6need/*') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the eight steps, in order
$J lab.u01.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u01.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u01.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u01.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u01.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u01.drivers.Count branches > $R/branches.txt 2>&1

# step 6, the first try: Cache still reaches for the list's sentinel. javac refuses it.
(cd $L/steps/s6need && javac -d ../../out/need -cp ../../out Cache.java) \
  > $R/need-s6.txt 2>&1
errors=$(grep -c 'error: head has private access in NodeList' $R/need-s6.txt)
if [ "$errors" = "3" ]; then
  echo "VERDICT: PASS  javac refused it, 3 times over: head has private access in NodeList" >> $R/need-s6.txt
else
  echo "VERDICT: FAIL  javac did not say what the page says" >> $R/need-s6.txt
fi

$J lab.u01.steps.s6.Run > $R/s6.txt 2>&1
$J lab.u01.drivers.Count pointers > $R/pointers.txt 2>&1
$J lab.u01.steps.s7.Run > $R/s7.txt 2>&1
$J lab.u01.steps.s8.Run > $R/s8.txt 2>&1

# the product: the entry file, the oracle, the wrong version, the stepper's recording
$J Main > $R/main.txt 2>&1
if [ "$(grep -c . $R/main.txt)" = "10" ] && grep -q 'put c=3               keys \[a, c\]' $R/main.txt; then
  echo "VERDICT: PASS  Main ran to its end: 10 lines, and b left when c arrived" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main did not print what the page says" >> $R/main.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1
$J lab.u01.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u01.drivers.Trace > $R/trace.txt 2>&1

# the grader, on the reference answer (this stage's own product files)
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1

tail -q -n 1 $R/*.txt
