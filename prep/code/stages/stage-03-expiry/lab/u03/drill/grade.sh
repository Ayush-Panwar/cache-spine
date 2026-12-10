#!/usr/bin/env bash
# Grades a rebuilt stage three, or the ten-minute rep on top of it. It copies every
# .java file of your folder (not its lab/, its out/ or its *Main.java) beside the
# checks, compiles them together and runs the checks, through the builder, the
# constructors, get, put, size, keys and sweep only.
#
#   bash lab/u03/drill/grade.sh                      the rebuild; your folder: prep/drills/u03
#   bash lab/u03/drill/grade.sh some/folder          the rebuild, any other folder
#   bash lab/u03/drill/grade.sh absorb               the ten-minute rep (getAverage)
#   bash lab/u03/drill/grade.sh absorb some/folder   the ten-minute rep, any other folder
#
# A second folder, if given, is laid over yours before compiling; run-all.sh uses it
# to grade the reference answer of the ten-minute rep.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
checks=Grade
if [ "${1:-}" = "absorb" ]; then
  checks=Absorb
  shift
fi
yours="${1:-$here/../../../../../../drills/u03}"
over="${2:-}"
if [ ! -d "$yours" ]; then
  echo "no folder $yours"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
yours="$(cd "$yours" && pwd)"
[ -n "$over" ] && [ -d "$over" ] && over="$(cd "$over" && pwd)"
tmp="$(mktemp -d)"
mkdir -p "$tmp/src"
(cd "$yours" && find . -name '*.java' -not -path './lab/*' -not -path './out/*' \
  -not -name '*Main.java' | while read -r f; do
    mkdir -p "$tmp/src/$(dirname "$f")" && cp "$f" "$tmp/src/$f"
  done)
[ -n "$over" ] && [ -d "$over" ] && cp -r "$over"/. "$tmp/src/"
if [ -z "$(find "$tmp/src" -name '*.java')" ]; then
  echo "no .java files in $yours"
  echo "VERDICT: FAIL  nothing to grade"
  rm -rf "$tmp"
  exit 0
fi
cp "$here/$checks.java" "$tmp/src/$checks.java"
if ! (cd "$tmp/src" && javac -nowarn -d ../out $(find . -name '*.java' | sort)) 2>&1; then
  echo "VERDICT: FAIL  it does not compile against the checks"
  rm -rf "$tmp"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$tmp/out" $checks
rm -rf "$tmp"
exit 0
