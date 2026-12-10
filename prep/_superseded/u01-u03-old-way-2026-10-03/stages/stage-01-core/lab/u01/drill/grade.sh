#!/usr/bin/env bash
# Grades a rebuild of the core against the oracle.
#
#   bash lab/u01/drill/grade.sh <your folder>
#
# <your folder> holds what you typed: models/Entry.java and services/Cache.java.
# Your Cache needs the constructor Cache(int), get, put, size and audit(), with the
# names the oracle uses. Nothing is written into your folder.
#
# It compiles your two folders with this stage's lab/oracle and runs RandomOps: the
# named edges, then eight fixed seeds, the invariant sheet and a slow model checked
# after every operation. The last line is the verdict.
#
# run-all.sh runs this on the stage itself and keeps the result as
# lab/u01/runs/grader-on-reference.txt, so you can see what a pass looks like.
set -u
stage="$(cd "$(dirname "$0")/../../.." && pwd)"
mine="${1:-}"
if [ -z "$mine" ] || [ ! -d "$mine/services" ] || [ ! -d "$mine/models" ]; then
  echo "usage: bash lab/u01/drill/grade.sh <a folder holding models/ and services/>"
  exit 1
fi
mine="$(cd "$mine" && pwd)"
build="$stage/out/grade"
rm -rf "$build" && mkdir -p "$build"

if ! javac -nowarn -d "$build" "$mine"/models/*.java "$mine"/services/*.java \
    "$stage"/lab/oracle/*.java; then
  echo "VERDICT: FAIL it does not compile against the oracle (see the errors above)"
  exit 1
fi
java -Dstdout.encoding=UTF-8 -cp "$build" lab.oracle.RandomOps
