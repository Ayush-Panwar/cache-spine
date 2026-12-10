#!/usr/bin/env bash
# Grades the rebuild: stage 2's cache with expiry added.
#
#   bash lab/u03/drill/grade.sh <your folder>
#
# <your folder> starts as a copy of lab/u03/before (stage 2's product) and ends with
# models/, services/ and strategies/. It needs, with the names the oracle uses:
#   strategies/EvictionPolicy   one more method: remove(key), in all four rules
#   strategies/ExpiryPolicy     afterWrite(now, ttl), afterRead(now, ttl, deadline)
#   strategies/AfterWrite, strategies/AfterAccess
#   services/Cache              Cache(int), Cache(int, EvictionPolicy), and
#                               Cache(int, EvictionPolicy, LongSupplier clock,
#                                     long ttl, ExpiryPolicy)
#                               get, put(key, value), put(key, value, ttl),
#                               sweep(maxWork) returning how many entries left,
#                               size, setPolicy, audit()
#   audit() gains three keys:   "now"        the clock's reading, a Long
#                               "deadlines"  a sorted map, key to deadline, of the
#                                            held entries that have a deadline
#                               "heap"       a list of "deadline:key" strings
# Nothing is written into your folder.
#
# It compiles your three folders with this stage's lab/oracle and runs RandomOps: the
# named edges, eight fixed seeds per rule and eight that change the rule, with ticks
# and sweeps among the calls, the sheet and a slow model checked after every one.
# The last line is the verdict.
#
# run-all.sh runs this on the stage itself and keeps the result as
# lab/u03/runs/grader-on-reference.txt, so you can see what a pass looks like.
set -u
stage="$(cd "$(dirname "$0")/../../.." && pwd)"
mine="${1:-}"
if [ -z "$mine" ] || [ ! -d "$mine/services" ] || [ ! -d "$mine/strategies" ]; then
  echo "usage: bash lab/u03/drill/grade.sh <a folder holding models/ services/ strategies/>"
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
java -Dstdout.encoding=UTF-8 -cp "$build" lab.oracle.RandomOps
