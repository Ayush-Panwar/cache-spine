#!/usr/bin/env bash
# Grades the expiring set and counter card: one class, ExpiringCounter, in the default package.
#
#   bash lab/u16/drill/grade.sh              your answer: attempt/ExpiringCounter.java
#   bash lab/u16/drill/grade.sh some/folder  any other folder holding ExpiringCounter.java
#
# It compiles the cache in this folder, your file and lab/u16/drill/Grade.java, runs
# the checks, and ends in one VERDICT line.
#
# run-all.sh runs it on lab/u16/reference into lab/u16/runs/grade-reference.txt, and
# on lab/u16/wrong inside lab/u16/runs/grade-wrong.txt.
set -u
cd "$(dirname "$0")/../../.." || exit 1
NAME=ExpiringCounter
A="${1:-attempt}"
O="lab/u16/out/grade-$(basename "$A")"
if [ ! -f "$A/$NAME.java" ]; then
  echo "VERDICT: FAIL  there is no $A/$NAME.java to grade"
  exit 0
fi
rm -rf "$O" && mkdir -p "$O"
javac -nowarn -d "$O" \
  $(find models services strategies repository -name '*.java') \
  "$A"/*.java lab/u16/drill/Grade.java 2>&1 | head -40
if [ ! -f "$O/Grade.class" ]; then
  echo "VERDICT: FAIL  $A/$NAME.java does not compile against the cache and the checks"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$O" Grade
exit 0
