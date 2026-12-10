#!/usr/bin/env bash
# Records every run the page of unit fourteen quotes.
#
#   bash prep/drills/u14/run-all.sh
#
#   runs/receipts.txt         receipts.js: every claim of the defence, counted from the
#                             sixteen stage folders and their recorded diffs
#   runs/receipts.json        the same figures, for the page
#   runs/tower.json           the fifteen changes, one frame each, for the stepper
#   runs/owned.txt            lab/Owned.java on the last stage: four weak points shown
#   runs/grade-reference.txt  grade.js on the model sheet
#   runs/grade-wrong.txt      grade.js on a sheet with the usual mistakes
#
# It reads prep/code/stages and writes only under prep/drills/u14.
set -u
cd "$(dirname "$0")" || exit 0
S=../../code/stages/stage-16-durable
mkdir -p runs out

node receipts.js > /dev/null || echo "receipts.js failed"
grep '^VERDICT' runs/receipts.txt | sed 's/^/receipts: /'

rm -rf out/*
if javac -d out $(find "$S/models" "$S/services" "$S/strategies" "$S/repository" \
    -name '*.java') lab/Owned.java > runs/owned-compile.txt 2>&1; then
  java -cp out Owned > runs/owned.txt 2>&1
else
  echo "VERDICT: FAIL  Owned.java did not compile (runs/owned-compile.txt)" > runs/owned.txt
fi
grep '^VERDICT' runs/owned.txt | sed 's/^/owned: /'

node grade.js reference/defence.txt > runs/grade-reference.txt 2>&1
grep '^VERDICT' runs/grade-reference.txt | sed 's/^/the model sheet: /'

node grade.js reference/wrong.txt 2>&1 \
  | sed 's/^VERDICT: FAIL/the grader: FAIL/' > runs/grade-wrong.txt
if grep -q '^the grader: FAIL' runs/grade-wrong.txt; then
  echo "VERDICT: PASS  the grader refused the sheet with the usual mistakes" >> runs/grade-wrong.txt
else
  echo "VERDICT: FAIL  the grader did not refuse the wrong sheet" >> runs/grade-wrong.txt
fi
grep '^VERDICT' runs/grade-wrong.txt | sed 's/^/the wrong sheet: /'
exit 0
