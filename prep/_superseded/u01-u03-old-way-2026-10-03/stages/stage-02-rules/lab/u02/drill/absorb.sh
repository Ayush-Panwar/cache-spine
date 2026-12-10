#!/usr/bin/env bash
# Grades the ten-minute rep: a new rule, "mru", added to the finished stage.
#
#   bash lab/u02/drill/absorb.sh <your folder>
#
# <your folder> is a copy of this stage's models/, services/ and strategies/, plus
# your strategies/MruPolicy.java and your line for "mru" in strategies/Policies.java
# (in byName and in names). Most recently used: when the cache is full, the key
# used last leaves. keys() ends with the key that leaves next.
# Nothing is written into your folder.
#
# It compiles your folder with this stage's lab/oracle and runs RandomOps for the
# four rules of the stage and yours: one named edge for mru, eight fixed seeds under
# it, and switches to it and away from it. The last line is the verdict.
#
# run-all.sh runs this on the stage plus the answer in lab/u02/drill/answer and
# keeps the result as lab/u02/runs/absorb-on-reference.txt.
set -u
stage="$(cd "$(dirname "$0")/../../.." && pwd)"
mine="${1:-}"
if [ -z "$mine" ] || [ ! -d "$mine/services" ] || [ ! -d "$mine/strategies" ]; then
  echo "usage: bash lab/u02/drill/absorb.sh <a folder holding models/ services/ strategies/>"
  exit 1
fi
mine="$(cd "$mine" && pwd)"
build="$stage/out/absorb-grade"
rm -rf "$build" && mkdir -p "$build"

if ! javac -nowarn -d "$build" "$mine"/models/*.java "$mine"/services/*.java \
    "$mine"/strategies/*.java "$stage"/lab/oracle/*.java; then
  echo "VERDICT: FAIL it does not compile against the oracle (see the errors above)"
  exit 1
fi
java -Dstdout.encoding=UTF-8 -cp "$build" lab.oracle.RandomOps lru lfu fifo clock mru
