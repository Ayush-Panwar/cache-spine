#!/usr/bin/env bash
# Re-runs every program unit one ships, and writes every file under lab/u01/runs/.
# Nothing in that folder is typed by hand. Run from anywhere:
#
#   bash lab/u01/run-all.sh
#
# It compiles twice, into two throwaway folders: once with the real services/Cache.java,
# once with the wrong one from lab/u01/wrong/ in its place. The same drivers and the
# same oracle then run against each.
set -u
cd "$(dirname "$0")/../.." || exit 1
RUNS=lab/u01/runs
mkdir -p "$RUNS"
WORK=$(mktemp -d 2>/dev/null || mktemp -d -t u01)
trap 'rm -rf "$WORK"' EXIT

LAB="lab/oracle/Invariants.java lab/oracle/RandomOps.java lab/u01/drivers/Trace.java"
PRODUCT="Main.java models/*.java strategies/*.java"

{
  echo "javac $(javac -version 2>&1)"
  echo
  echo "the product, with the oracle and this unit's driver:"
  ls $PRODUCT services/*.java $LAB | sed 's|^|  |'
  echo "the wrong version, swapped in for services/Cache.java:"
  echo "  lab/u01/wrong/services/Cache.java"
  echo
} > "$RUNS/compile.txt"

fail=0
javac -d "$WORK/right" -nowarn $PRODUCT services/*.java $LAB 2>> "$RUNS/compile.txt" || fail=1
javac -d "$WORK/wrong" -nowarn $PRODUCT lab/u01/wrong/services/Cache.java $LAB \
  2>> "$RUNS/compile.txt" || fail=1
if [ "$fail" -ne 0 ]; then
  echo "status: FAILED" >> "$RUNS/compile.txt"
  echo "compile failed — see $RUNS/compile.txt" >&2
  exit 1
fi
echo "status: OK" >> "$RUNS/compile.txt"

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8"
$J -cp "$WORK/right" Main                 > "$RUNS/demo.txt"   2>&1
$J -cp "$WORK/right" lab.oracle.RandomOps > "$RUNS/oracle.txt" 2>&1
$J -cp "$WORK/right" lab.u01.drivers.Trace "$RUNS/decides.json" \
  "The cache that decides first, then changes." > "$RUNS/trace-decides.txt" 2>&1
$J -cp "$WORK/wrong" lab.u01.drivers.Trace "$RUNS/evictfirst.json" \
  "The cache that makes room first, then looks." > "$RUNS/trace-evictfirst.txt" 2>&1

# The grader, run on the reference and on the wrong version. It writes
# lab/u01/runs/grader-selftest.txt itself.
bash lab/u01/drill/selftest.sh > /dev/null 2>&1

for f in demo oracle trace-decides trace-evictfirst grader-selftest; do
  if ! grep -q '^VERDICT: ' "$RUNS/$f.txt"; then
    echo "no VERDICT line in $RUNS/$f.txt" >&2
    fail=1
  fi
done
for j in decides evictfirst; do
  [ -s "$RUNS/$j.json" ] || { echo "no recording at $RUNS/$j.json" >&2; fail=1; }
done
[ "$fail" -eq 0 ] && echo "stage-01-core lab/u01: compiled and ran"
exit "$fail"
