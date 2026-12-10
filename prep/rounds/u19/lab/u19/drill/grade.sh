#!/usr/bin/env bash
# Grades the dependency round. Run it from anywhere:
#
#   bash lab/u19/drill/grade.sh               your answer: the folder attempt/
#   bash lab/u19/drill/grade.sh some/folder   any other folder
#
# Your folder needs services/Cache.java (package services, class Cache<K, V>) and
# whatever else you wrote for it. It is compiled with lab/u19/drill/Grade.java, and
# the oracle calls only: new Cache<>(capacity), get, put, size, addDependency(child,
# parent), order(key), and for the follow-up new Cache<>(capacity, true). Nothing here
# reads how you built it. It ends in one VERDICT line.
#
# run-all.sh runs it on lab/u19/model into lab/u19/runs/grade-model.txt, and on the
# wrong version inside lab/u19/runs/grade-wrong.txt.
set -u
cd "$(dirname "$0")/../../.." || exit 1
A="${1:-attempt}"
O="lab/u19/out/grade-$(basename "$A")"
if [ ! -f "$A/services/Cache.java" ]; then
  echo "VERDICT: FAIL  there is no $A/services/Cache.java to grade"
  exit 0
fi
rm -rf "$O" && mkdir -p "$O"
javac -nowarn -d "$O" $(find "$A" -name '*.java') lab/u19/drill/Grade.java 2>&1 | head -40
if [ ! -f "$O/Grade.class" ]; then
  echo "VERDICT: FAIL  $A does not compile against the oracle (see the methods it calls, above in this script)"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$O" Grade
exit 0
