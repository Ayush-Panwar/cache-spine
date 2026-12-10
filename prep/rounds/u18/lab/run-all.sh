#!/usr/bin/env bash
# Makes every recording the ladder round's page quotes, once, into lab/runs/. Every one
# ends in a VERDICT line. Nothing is timed: the clock is moved by hand.
#
#   bash lab/run-all.sh        (from anywhere; it moves to the round's folder itself)
#
# Writes:
#   model-part1.txt .. model-part4.txt   grade.sh N on model/partN (lab/oracle/Grade.java)
#   wrong-part3.txt, wrong-part4.txt     grade.sh on lab/wrong/partN, its lines indented,
#                                        and this script's line saying it was refused
#   trace.json, trace.txt                lab/drivers/Trace.java on model/part4
#   cost.txt                             lab/record.js (also writes every DIFF.json)
#   compile.txt                          the compiler that built all of it
set -u
cd "$(dirname "$0")/.." || exit 1
R=lab/runs
O=lab/out
rm -rf "$O" && mkdir -p "$O" "$R"

for i in 1 2 3 4; do
  mkdir -p "$O/model/part$i"
  javac -nowarn -d "$O/model/part$i" model/part$i/*.java || exit 1
  bash grade.sh $i model/part$i > $R/model-part$i.txt 2>&1
done
{
  javac -version 2>&1 | sed 's/^/javac /'
  echo "VERDICT: PASS  the four parts of the model answer each compiled alone"
} > $R/compile.txt

refused() {   # part, folder, recording
  {
    echo "the grader, part $1, on $2:"
    bash grade.sh "$1" "$2" 2>&1 | sed 's/^/  | /'
  } > "$3"
  no=$(grep -c '^  | FAIL' "$3")
  all=$(grep -c '^  | \(ok  \|FAIL\)' "$3")
  if grep -q '^  | VERDICT: FAIL' "$3"; then
    echo "VERDICT: PASS  the grader refused this answer: $no of $all requirement lines did not hold" >> "$3"
  else
    echo "VERDICT: FAIL  the grader accepted this answer" >> "$3"
  fi
}
refused 3 lab/wrong/part3 $R/wrong-part3.txt
refused 4 lab/wrong/part4 $R/wrong-part4.txt

mkdir -p "$O/trace"
javac -nowarn -d "$O/trace" model/part4/*.java lab/drivers/Trace.java || exit 1
java -Dstdout.encoding=UTF-8 -cp "$O/trace" Trace $R > /dev/null

node lab/record.js "$O/model" > /dev/null

for f in compile model-part1 model-part2 model-part3 model-part4 wrong-part3 wrong-part4 trace cost; do
  printf '%-16s %s\n' "$f.txt" "$(tail -1 $R/$f.txt)"
done
