#!/usr/bin/env bash
# Grades the ladder round, one part at a time.
#
#   bash grade.sh 1              part 1, on your code in attempt/
#   bash grade.sh 3              parts 1, 2 and 3: the earlier parts are run again
#   bash grade.sh 4 model/part4  any other folder that holds KeyValueStore.java
#
# Your code: a public class KeyValueStore with no package line, in attempt/, with any
# other classes it needs beside it. The grader compiles that folder with the
# requirement lines of the parts asked for (lab/oracle/Part1.java ..), runs them, and
# ends in one VERDICT line. Nothing is timed: the clock in part 3 is moved by hand.
set -u
cd "$(dirname "$0")" || exit 1
N="${1:-1}"
A="${2:-attempt}"
case "$N" in 1|2|3|4) ;; *) echo "VERDICT: FAIL  the part is 1, 2, 3 or 4"; exit 0 ;; esac
if [ ! -f "$A/KeyValueStore.java" ]; then
  echo "VERDICT: FAIL  part $N: there is no $A/KeyValueStore.java to grade"
  exit 0
fi
O="lab/out/grade-$(echo "$A" | tr '/' '-')-$N"
rm -rf "$O" && mkdir -p "$O"
PARTS=""
for i in $(seq 1 "$N"); do PARTS="$PARTS lab/oracle/Part$i.java"; done
javac -nowarn -d "$O" "$A"/*.java lab/oracle/Check.java lab/oracle/Grade.java $PARTS 2>&1 | head -40
if [ ! -f "$O/Grade.class" ] || [ ! -f "$O/Part$N.class" ]; then
  echo "VERDICT: FAIL  part $N: $A does not compile against the requirement lines of parts 1 to $N"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$O" Grade "$N"
exit 0
