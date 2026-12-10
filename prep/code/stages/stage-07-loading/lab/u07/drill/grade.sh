#!/usr/bin/env bash
# Grades a rebuilt stage seven, or the fifteen-minute rep on top of it. It copies every
# .java file of your folder (not its lab/, its out/ or its *Main.java) beside the
# checks, compiles the lot and runs the checks. They use only what a caller can see.
#
#   bash lab/u07/drill/grade.sh                      the rebuild; your folder: prep/drills/u07
#   bash lab/u07/drill/grade.sh some/folder          the rebuild, any other folder
#   bash lab/u07/drill/grade.sh absorb               the fifteen-minute rep, prep/drills/u07
#   bash lab/u07/drill/grade.sh absorb some/folder   the fifteen-minute rep, any other folder
#
# run-all.sh runs the rebuild's checks on this stage's own files into
# lab/u07/runs/grade-reference.txt.
# A folder given after yours is laid over your files before compiling; run-all.sh
# uses that to grade the reference answer of the fifteen-minute rep.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
checks=Grade
if [ "${1:-}" = "absorb" ]; then
  checks=Absorb
  shift
fi
yours="${1:-$here/../../../../../../drills/u07}"
over="${2:-}"
if [ ! -d "$yours" ] || [ -z "$(find "$yours" -name '*.java' -not -path '*/lab/*' -not -path '*/out/*')" ]; then
  echo "  no .java files to grade in the folder given"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
work="$(mktemp -d)"
mkdir -p "$work/src"
(cd "$yours" && find . -name '*.java' -not -path './lab/*' -not -path './out/*' \
  -not -name '*Main.java' | while read -r f; do
    mkdir -p "$work/src/$(dirname "$f")" && cp "$f" "$work/src/$f"
  done)
if [ -n "$over" ] && [ -d "$over" ]; then cp -r "$over"/. "$work/src/"; fi
cp "$here/$checks.java" "$work/src/$checks.java"
if ! (cd "$work/src" && javac -nowarn -d "$work/out" $(find . -name '*.java') 2> "$work/javac.txt"); then
  grep -m 3 'error:' "$work/javac.txt" | tr -d '\r' | sed -e 's|^\.[\\/]||' -e 's/^/  /'
  echo "VERDICT: FAIL  it does not compile against the checks"
  rm -rf "$work"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$work/out" "$checks"
rm -rf "$work"
exit 0
