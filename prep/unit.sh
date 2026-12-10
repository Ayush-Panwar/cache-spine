#!/usr/bin/env bash
# The loop you run while writing a unit: rebuild the pages, print the page warnings.
#
#   bash prep/unit.sh u03
#   bash prep/unit.sh            (all pages, no single unit singled out)
#
# WARNINGS ONLY (learner ruling 2026-10-02: no verify, nothing blocks a unit). The page
# checks print WARN lines; this script exits 0 unless the page build itself throws, and
# even then nothing else is waiting on it. Copy every WARN line you cannot clear into the
# "Wrong or unsure" list of your report section.
set -u
cd "$(dirname "$0")" || exit 1
# One page build at a time: several units may be built at once (prep/chain-par.js). The lock is
# a directory; it is waited on for two minutes at most, then the build goes on and says so.
LOCKDIR="$(pwd)/.page-lock"
for _ in $(seq 1 120); do mkdir "$LOCKDIR" 2>/dev/null && { LOCKED=1; break; }; [ "${SAID:-}" ] || { echo "  (waiting for another unit's page build to finish)"; SAID=1; }; sleep 1; done
[ "${LOCKED:-}" ] || echo "  WARN lock: waited two minutes for another page build; going on without the lock"
trap '[ "${LOCKED:-}" ] && rmdir "$LOCKDIR" 2>/dev/null' EXIT
u="${1:-}"

out=$(cd build && node build.js 2>&1); rc=$?
if [ $rc -ne 0 ]; then
  echo "THE PAGE BUILD THREW (fix the lesson file; this is not a check):"
  printf '%s\n' "$out"
  exit 0
fi
printf '%s\n' "$out" | head -1 | sed 's/^/  /'
if [ -n "$u" ]; then
  printf '%s\n' "$out" | grep -E "^  $u:" | sed 's/^/  /'
fi

echo
(cd build && node gates/run.js > /dev/null 2>&1)
if grep -q '^WARN' build/out/report.txt 2>/dev/null; then
  echo "  PAGE WARNINGS (they never stop a unit; report the ones you leave):"
  grep -A4 '^WARN' build/out/report.txt | sed 's/^/    /'
else
  echo "  no page warnings"
fi
exit 0
