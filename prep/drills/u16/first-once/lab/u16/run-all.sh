#!/usr/bin/env bash
# Compiles and runs everything the first-user-seen-once card quotes, once, each
# into lab/u16/runs/. Every recording ends in a VERDICT line. Nothing is timed.
#
#   bash lab/u16/run-all.sh        (from anywhere; it moves to the card folder itself)
#
# Writes: need.txt (lab.u16.drivers.Need), trace.txt and trace.json (Trace, on the
# reference answer), grade-reference.txt (the grader on the reference answer),
# grade-wrong.txt (the grader on the wrong answer, its lines indented, and one line
# of this script's saying whether it was refused).
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u16
R=$L/runs
O=$L/out/drivers
rm -rf "$L/out" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $L/reference/*.java $(find $L/drivers -name '*.java') || exit 1
J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

$J lab.u16.drivers.Need > $R/need.txt 2>&1
$J Trace > $R/trace.txt 2>&1

bash $L/drill/grade.sh $L/reference > $R/grade-reference.txt 2>&1

{
  echo "the grader, on lab/u16/wrong:"
  bash $L/drill/grade.sh $L/wrong 2>&1 | sed 's/^/  | /'
} > $R/grade-wrong.txt
no=$(grep -c '^  | FAIL' $R/grade-wrong.txt)
all=$(grep -c '^  | \(ok  \|FAIL\)' $R/grade-wrong.txt)
if grep -q '^  | VERDICT: FAIL' $R/grade-wrong.txt; then
  echo "VERDICT: PASS  the grader refused the wrong answer: $no of $all checks did not hold" >> $R/grade-wrong.txt
else
  echo "VERDICT: FAIL  the grader accepted the wrong answer" >> $R/grade-wrong.txt
fi
tail -1 $R/need.txt; tail -1 $R/trace.txt; tail -1 $R/grade-reference.txt; tail -1 $R/grade-wrong.txt
