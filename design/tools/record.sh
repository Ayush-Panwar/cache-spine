#!/usr/bin/env bash
# Peel the tower, run every stage, count the reshapes, and record all of it in design/RUN.txt.
# Then refresh the two tables in design/STAGES.md from that record, so no number there is typed.
#
#   bash design/tools/record.sh        (about two minutes)
set -u
cd "$(dirname "$0")/../.." || exit 1
node design/tools/peel.js > design/RUN.txt
{
  echo
  echo "== bash design/tools/run.sh   ($(date '+%Y-%m-%d %H:%M'), $(java -version 2>&1 | head -1)) =="
  bash design/tools/run.sh
  echo
  echo "== node design/tools/reshape.js --detail =="
  node design/tools/reshape.js --detail
  echo
  echo "== lines wider than 84 columns, all stages and final =="
  cat $(find design/stages design/final -name '*.java' -not -path '*/out/*') | awk 'length > 84' | wc -l
} >> design/RUN.txt 2>&1
node design/tools/stages-tables.js
grep -c 'VERDICT: PASS' design/RUN.txt | sed 's/^/oracles passing: /'
grep -E 'FAIL|ERROR|DIFFER|COMPILE' design/RUN.txt | head
tail -4 design/RUN.txt
