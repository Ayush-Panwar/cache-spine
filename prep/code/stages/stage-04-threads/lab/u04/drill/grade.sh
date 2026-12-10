#!/usr/bin/env bash
# Grades a rebuilt stage four, or the ten-minute rep on top of it. It compiles every
# .java file in your folder (not its lab/, its out/ or its *Main.java) together with
# the checks and runs them, through the public methods of Cache and CacheBuilder only.
#
#   bash lab/u04/drill/grade.sh                      the rebuild; your folder: prep/drills/u04
#   bash lab/u04/drill/grade.sh some/folder          the rebuild, any other folder
#   bash lab/u04/drill/grade.sh absorb               the ten-minute rep (getRandom), prep/drills/u04
#   bash lab/u04/drill/grade.sh absorb some/folder   the ten-minute rep, any other folder
#
# Your folder is a copy of stage three (models/, services/, strategies/) that you have
# changed. Nothing here reads how you built it.
# A third argument is a folder whose files are laid over yours before compiling;
# run-all.sh uses it to grade the reference answer of the ten-minute rep.
# run-all.sh runs the rebuild's checks on this stage's own files into
# lab/u04/runs/grade-reference.txt.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
checks=Grade
if [ "${1:-}" = "absorb" ]; then
  checks=Absorb
  shift
fi
yours="${1:-$here/../../../../../../drills/u04}"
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
if ! (cd "$tmp/src" && javac -nowarn -d "$tmp/out" $(find . -name '*.java')) > "$tmp/javac.txt" 2>&1; then
  # what javac said, without the temporary folder's name in it
  grep 'error:' "$tmp/javac.txt" | sed 's/^\.\///' | sort -u | head -5 | sed 's/^/  /'
  grep -A1 'symbol:' "$tmp/javac.txt" | grep 'symbol:' | sort -u | head -5 | sed 's/^ */    /'
  echo "VERDICT: FAIL  it does not compile against the checks"
  rm -rf "$tmp"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$tmp/out" $checks
rm -rf "$tmp"
exit 0
