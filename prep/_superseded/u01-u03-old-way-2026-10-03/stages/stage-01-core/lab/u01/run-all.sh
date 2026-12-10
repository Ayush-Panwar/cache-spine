#!/usr/bin/env bash
# Runs everything unit one's page quotes. Each line below names the program and the
# file its output goes to; nothing on the page is typed.
#
#   bash lab/u01/run-all.sh        (from the stage folder; stage.sh calls it too)
#
# Counts only, never wall time, so every recording is the same on every run.
set -u
cd "$(dirname "$0")/../.." || exit 1
R=lab/u01/runs
O=out/u01
mkdir -p "$R"
rm -rf "$O" out/u01-wrong
mkdir -p "$O" out/u01-wrong

javac -nowarn -d "$O" Main.java models/*.java services/*.java lab/oracle/*.java \
  $(find lab/u01/steps lab/u01/drivers -name '*.java') || exit 1
J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the six steps, in the order the page grows them
$J lab.u01.steps.s1.Run       > "$R/s1.txt" 2>&1
$J lab.u01.steps.s2.Run       > "$R/s2.txt" 2>&1
$J lab.u01.steps.s3.Run       > "$R/s3.txt" 2>&1
$J lab.u01.steps.s4.Run       > "$R/s4.txt" 2>&1
$J lab.u01.steps.s4.NoGuards  > "$R/s4-no-guards.txt" 2>&1
$J lab.u01.steps.s5.Run       > "$R/s5.txt" 2>&1
$J lab.u01.steps.s5.Edges     > "$R/s5-edges.txt" 2>&1

# the finished cache
$J lab.u01.drivers.Edges      > "$R/edges.txt" 2>&1
$J lab.u01.drivers.Trace      > "$R/trace.json" 2>&1
$J Main                       > "$R/main.txt" 2>&1 || true

# the grader, on the reference: what a pass looks like
bash lab/u01/drill/grade.sh . > "$R/grader-on-reference.txt" 2>&1

# one wrong version, as a teaching run: the eviction forgets the map
javac -nowarn -d out/u01-wrong models/*.java lab/u01/wrong/services/Cache.java \
  lab/oracle/*.java || exit 1
W="java -Dstdout.encoding=UTF-8 -cp out/u01-wrong"
$W lab.oracle.RandomOps > "$R/oracle-on-wrong.txt" 2>&1
exit 0
