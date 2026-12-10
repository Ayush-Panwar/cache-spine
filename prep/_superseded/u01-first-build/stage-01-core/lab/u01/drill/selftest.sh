#!/usr/bin/env bash
# Runs the grader on two trees and records what it said in
# lab/u01/runs/grader-selftest.txt:
#   1. the reference (this stage's own root), which it must pass;
#   2. the same tree with lab/u01/wrong/services/Cache.java swapped in (the cache that
#      makes room before it looks, shown on the unit's page), which it must refuse.
#
#   bash lab/u01/drill/selftest.sh
set -u
cd "$(dirname "$0")/../../.." || exit 1
LOG=lab/u01/runs/grader-selftest.txt
mkdir -p lab/u01/runs
WORK=$(mktemp -d 2>/dev/null || mktemp -d -t selftest)
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$WORK/wrong/services"
cp -r Main.java models strategies "$WORK/wrong/"
cp lab/u01/wrong/services/Cache.java "$WORK/wrong/services/Cache.java"

{
  echo "the grader on the reference (the stage root)"
  ref=$(bash lab/u01/drill/grade.sh . 2>&1)
  printf '%s\n' "$ref" | sed 's/^/  | /'
  if printf '%s\n' "$ref" | tail -1 | grep -q '^VERDICT: PASS'; then
    echo "  -> PASS, as expected"; ok1=1
  else
    echo "  -> the reference did not pass"; ok1=0
  fi
  echo
  echo "the grader on the cache that makes room before it looks"
  bad=$(bash lab/u01/drill/grade.sh "$WORK/wrong" 2>&1)
  printf '%s\n' "$bad" | sed 's/^/  | /'
  if printf '%s\n' "$bad" | tail -1 | grep -q '^VERDICT: FAIL'; then
    echo "  -> FAIL, as expected"; ok2=1
  else
    echo "  -> the wrong version was not refused"; ok2=0
  fi
  echo
  if [ "$ok1" = 1 ] && [ "$ok2" = 1 ]; then
    echo "VERDICT: PASS the grader passed the reference and refused the wrong version"
  else
    echo "VERDICT: FAIL the grader did not tell the two apart"
  fi
} | tee "$LOG"
