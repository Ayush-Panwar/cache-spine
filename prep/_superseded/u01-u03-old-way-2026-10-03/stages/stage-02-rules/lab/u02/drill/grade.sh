#!/usr/bin/env bash
# Grades the rebuild: stage 1's cache with the rule extracted and one rule added.
#
#   bash lab/u02/drill/grade.sh <your folder>
#
# <your folder> starts as a copy of lab/u02/before (stage 1's product) and ends with
# models/, services/ and strategies/. It needs, with the names the oracle uses:
#   strategies/EvictionPolicy   onInsert, onRead, onWrite, evict, keys
#   strategies/LruPolicy, strategies/FifoPolicy
#   strategies/Policies         byName("lru"), byName("fifo"), names()
#   services/Cache              Cache(int), Cache(int, EvictionPolicy), get, put, size,
#                               setPolicy, audit()
# Nothing is written into your folder.
#
# It compiles your three folders with this stage's lab/oracle and runs RandomOps for
# the two rules: the named edges, eight fixed seeds per rule, eight more that change
# the rule while they run, the sheet and a slow model checked after every operation.
# The last line is the verdict.
#
# run-all.sh runs this on the stage itself and keeps the result as
# lab/u02/runs/grader-on-reference.txt, so you can see what a pass looks like.
set -u
stage="$(cd "$(dirname "$0")/../../.." && pwd)"
mine="${1:-}"
if [ -z "$mine" ] || [ ! -d "$mine/services" ] || [ ! -d "$mine/strategies" ]; then
  echo "usage: bash lab/u02/drill/grade.sh <a folder holding models/ services/ strategies/>"
  exit 1
fi
mine="$(cd "$mine" && pwd)"
build="$stage/out/grade"
rm -rf "$build" && mkdir -p "$build"

if ! javac -nowarn -d "$build" "$mine"/models/*.java "$mine"/services/*.java \
    "$mine"/strategies/*.java "$stage"/lab/oracle/*.java; then
  echo "VERDICT: FAIL it does not compile against the oracle (see the errors above)"
  exit 1
fi
java -Dstdout.encoding=UTF-8 -cp "$build" lab.oracle.RandomOps lru fifo
