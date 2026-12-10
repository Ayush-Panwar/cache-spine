#!/usr/bin/env bash
# Grades a rebuilt stage eleven, or the fifteen-minute rep on top of it. It compiles
# every .java file in your folder (not its lab/, its out/ or its *Main.java) together
# with the checks and runs them. Nothing here reads how you built it: the checks go
# through LeveledCache's constructor, put, get, remove, addDependency, levels, keys,
# lastTime, report, and what the listener and the loader see.
#
#   bash lab/u11/drill/grade.sh                      the rebuild; your folder: prep/drills/u11
#   bash lab/u11/drill/grade.sh some/folder          the rebuild, any other folder
#   bash lab/u11/drill/grade.sh absorb               the fifteen-minute rep, prep/drills/u11
#   bash lab/u11/drill/grade.sh absorb some/folder   the fifteen-minute rep, any other folder
#
# A third argument is a folder whose files are laid over yours before compiling;
# run-all.sh uses it to grade the reference answer of the fifteen-minute rep. It also
# runs the rebuild's checks on this stage's own files, into
# lab/u11/runs/grade-reference.txt.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
checks=Grade
if [ "${1:-}" = "absorb" ]; then
  checks=Absorb
  shift
fi
yours="${1:-$here/../../../../../../drills/u11}"
over="${2:-}"
if [ ! -d "$yours" ]; then
  echo "no folder $yours"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
yours="$(cd "$yours" && pwd)"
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
if ! (cd "$tmp/src" && javac -nowarn -d "$tmp/out" $(find . -name '*.java')) 2>&1; then
  echo "VERDICT: FAIL  it does not compile against the checks"
  rm -rf "$tmp"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$tmp/out" $checks
rm -rf "$tmp"
exit 0
