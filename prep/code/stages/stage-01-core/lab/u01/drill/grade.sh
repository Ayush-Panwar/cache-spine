#!/usr/bin/env bash
# Grades a rebuilt core. It compiles every .java file in your folder together with
# Grade.java and runs the eight checks, through the constructor, get, put, size and
# keys only.
#
#   bash lab/u01/drill/grade.sh                 your folder: prep/drills/u01
#   bash lab/u01/drill/grade.sh some/folder     any other folder
#
# Your folder needs services/Cache.java (package services, class Cache<K, V>) and
# whatever else you wrote for it. Nothing here reads how you built it.
# run-all.sh runs it on the reference answer into lab/u01/runs/grade-reference.txt.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
yours="${1:-$here/../../../../../../drills/u01}"
if [ ! -d "$yours" ]; then
  echo "no folder $yours"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
yours="$(cd "$yours" && pwd)"
files=$(cd "$yours" && find . -name '*.java' -not -path './lab/*' -not -path './out/*' \
  -not -name '*Main.java')
if [ -z "$files" ]; then
  echo "no .java files in $yours"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
tmp="$(mktemp -d)"
cp "$here/Grade.java" "$tmp/Grade.java"
if ! (cd "$yours" && javac -nowarn -d "$tmp/out" $files "$tmp/Grade.java") 2>&1; then
  echo "VERDICT: FAIL  it does not compile against the checks"
  rm -rf "$tmp"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$tmp/out" Grade
rm -rf "$tmp"
exit 0
