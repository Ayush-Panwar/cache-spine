#!/usr/bin/env bash
# Compiles and runs everything unit one's page quotes. Run by prep/stage.sh after the
# stage itself is compiled into out/, or by hand from anywhere:
#
#   bash prep/code/stages/stage-01-core/lab/u01/run-all.sh
#
# Every run is counted, never timed, so each file comes out the same every time.
set -u
cd "$(dirname "$0")/../.." || exit 1
R=lab/u01/runs
mkdir -p "$R" out
if [ ! -f out/services/Cache.class ] || [ ! -f out/lab/oracle/RandomOps.class ]; then
  javac -nowarn -d out $(find . -name '*.java' -not -path './lab/*' -not -path './out/*') \
    $(find ./lab/oracle -name '*.java') || exit 1
fi
javac -nowarn -d out -cp out \
  $(find ./lab/u01/steps ./lab/u01/wrong ./lab/u01/drivers -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp out"
$J lab.u01.steps.s1.Cache > $R/s1.txt 2>&1
$J lab.u01.steps.s2.Cache > $R/s2.txt 2>&1
$J lab.u01.steps.s3.Cache > $R/s3.txt 2>&1
$J lab.u01.steps.s4.Cache > $R/s4.txt 2>&1
$J lab.u01.steps.s5.Cache > $R/s5.txt 2>&1
$J lab.u01.steps.s6.Cache > $R/s6.txt 2>&1
$J lab.u01.drivers.Edges > $R/edges.txt 2>&1
$J lab.u01.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u01.drivers.Trace > $R/trace.json 2>&1
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# The entry file prints the demo and no verdict of its own, so the runner adds one.
if $J Main > $R/demo.txt 2>&1; then
  echo "VERDICT: PASS  Main ran to its end and printed $(wc -l < $R/demo.txt | tr -d ' ') lines" >> $R/demo.txt
else
  echo "VERDICT: FAIL  Main ended with an error" >> $R/demo.txt
fi

# The grader of the rebuild, run on this stage itself: the reference must pass it.
bash lab/u01/drill/grade.sh . > $R/grade-reference.txt 2>&1

grep -H '^VERDICT' $R/*.txt
exit 0
