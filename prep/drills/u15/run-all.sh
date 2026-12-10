#!/usr/bin/env bash
# Builds the seven reference answers from design/final/ and records every run the
# page of unit fifteen quotes.
#
#   bash prep/drills/u15/run-all.sh
#
#   make.js                     the card folders, DIFF.json in each, runs/cost.txt
#   <card>/runs/reference.txt   the card's checks on its reference answer
#   <card>/runs/wrong.txt       the same checks on its wrong version
#   runs/all.txt                every card's checks, and the invariant sheet's
#                               random operations, on the seven cards in one tree
#   runs/grid.txt               tally.js: the checks counted by way in or out
set -u
cd "$(dirname "$0")" || exit 0
CARDS="c11-scan c12-count c13-asof c35-nth c36-querykey c37-subkeys c30-storage"
node make.js > /dev/null || { echo "make.js failed"; exit 0; }

for c in $CARDS; do
  mkdir -p "$c/runs"
  bash grade.sh "$c" "$c" > "$c/runs/reference.txt" 2>&1
  bash grade.sh "$c" "$c" "$c/drill/wrong" 2>&1 \
    | sed 's/^VERDICT: FAIL/the grader: FAIL/' > "$c/runs/wrong.txt"
  if grep -q '^the grader: FAIL' "$c/runs/wrong.txt"; then
    echo "VERDICT: PASS  the grader refused the wrong version" >> "$c/runs/wrong.txt"
  else
    echo "VERDICT: FAIL  the grader did not refuse the wrong version" >> "$c/runs/wrong.txt"
  fi
  echo "$c: $(grep '^VERDICT' "$c/runs/reference.txt") | wrong: $(grep '^the grader' "$c/runs/wrong.txt")"
done

# the seven cards on one tree
A=runs/all.txt
bad=0
echo "The seven cards in one tree (all/): each card's checks, then the invariant sheet." > $A
for c in $CARDS; do
  v=$(bash grade.sh "$c" all 2>&1 | grep '^VERDICT' | sed 's/^VERDICT: //')
  echo "  $c on all/:  $v" >> $A
  case "$v" in PASS*) ;; *) bad=$((bad + 1)) ;; esac
done
tmp="$(mktemp -d)"
if (cd all && javac -nowarn -d "$tmp/out" $(find . -name '*.java' -not -path './drill/*')) >> $A 2>&1; then
  v=$(cd "$tmp" && java -Dstdout.encoding=UTF-8 -cp out lab.oracle.RandomOps 2>&1 | grep '^VERDICT' | sed 's/^VERDICT: //')
  echo "  lab/oracle/RandomOps on all/:  $v" >> $A
  case "$v" in PASS*) ;; *) bad=$((bad + 1)) ;; esac
else
  bad=$((bad + 1))
fi
rm -rf "$tmp"
if [ $bad -eq 0 ]; then
  echo "VERDICT: PASS  seven cards on one tree: every card's checks pass and the sheet holds" >> $A
else
  echo "VERDICT: FAIL  $bad of 8 runs on all/ did not pass" >> $A
fi
cat $A
node tally.js
cat runs/cost.txt
