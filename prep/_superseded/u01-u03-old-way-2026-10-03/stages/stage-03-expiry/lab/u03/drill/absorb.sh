#!/usr/bin/env bash
# Grades the ten-minute rep: getAverage() on the finished stage.
#
#   bash lab/u03/drill/absorb.sh <your folder>
#
# <your folder> is a copy of this stage's models/, services/ and strategies/, with
# one method added to services/Cache:
#   public double getAverage()   the mean of the values of the LIVE entries, as a
#                                double; 0 when there are none. The values are
#                                numbers. An entry that has expired is not live,
#                                whether or not anything has cleared it yet.
# Nothing is written into your folder.
#
# It compiles your folder with lab/u03/drill/AverageCheck.java and runs it: five
# named cases, then four fixed seeds of 2000 calls under each rule, with ticks and
# sweeps among them, getAverage() compared after every call with the average of
# what audit() says is live. The last line is the verdict.
#
# run-all.sh runs this on the stage plus the answer in lab/u03/drill/answer and
# keeps the result as lab/u03/runs/absorb-on-reference.txt.
set -u
stage="$(cd "$(dirname "$0")/../../.." && pwd)"
mine="${1:-}"
if [ -z "$mine" ] || [ ! -d "$mine/services" ] || [ ! -d "$mine/strategies" ]; then
  echo "usage: bash lab/u03/drill/absorb.sh <a folder holding models/ services/ strategies/>"
  exit 1
fi
mine="$(cd "$mine" && pwd)"
build="$stage/out/absorb-grade"
rm -rf "$build" && mkdir -p "$build"

if ! javac -nowarn -d "$build" "$mine"/models/*.java "$mine"/services/*.java \
    "$mine"/strategies/*.java "$stage"/lab/u03/drill/AverageCheck.java; then
  echo "VERDICT: FAIL it does not compile against the check (see the errors above)"
  exit 1
fi
java -Dstdout.encoding=UTF-8 -cp "$build" lab.u03.drill.AverageCheck
