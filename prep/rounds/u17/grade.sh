#!/usr/bin/env bash
# Grades the round. It compiles every .java file in your folder together with the
# oracle and runs one or more checks for each numbered requirement line, through
# TabKeeper only. Nothing here reads how you built it.
#
#   bash prep/rounds/u17/grade.sh core              at minute thirty: lines 1 to 6
#   bash prep/rounds/u17/grade.sh twist             at the end: 1 to 6 again, then 7, 8
#   bash prep/rounds/u17/grade.sh core some/folder  any other folder
#
# Your folder (prep/rounds/u17/attempt) needs TabKeeper.java with no package line,
# and whatever else you wrote for it, in any folders you like.
# When the core passes on your own folder, a copy is kept in attempt-at-core/, so
# that the twist can be shown to you as a diff: what you added, what you had to change.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
part="${1:-core}"
own=""
[ -z "${2:-}" ] && own=1
yours="${2:-$here/attempt}"
if [ "$part" != "core" ] && [ "$part" != "twist" ]; then
  echo "say which part: core, or twist"
  echo "VERDICT: FAIL  nothing was graded"
  exit 0
fi
if [ ! -d "$yours" ]; then
  echo "no folder $yours"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
yours="$(cd "$yours" && pwd)"
files=$(cd "$yours" && find . -name '*.java' -not -path './out/*')
if [ -z "$files" ]; then
  echo "no .java files in $yours"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
tmp="$(mktemp -d)"
graders="$here/grader/GradeCore.java"
main=GradeCore
if [ "$part" = "twist" ]; then
  graders="$graders $here/grader/GradeTwist.java"
  main=GradeTwist
  if [ -n "$own" ] && [ -d "$here/attempt-at-core" ]; then
    node "$here/record.js" --between "$here/attempt-at-core" "$yours"
  fi
fi
if ! (cd "$yours" && javac -nowarn -d "$tmp/out" $files $graders) 2>&1; then
  echo "VERDICT: FAIL  it does not compile against the oracle"
  rm -rf "$tmp"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$tmp/out" $main | tee "$tmp/said.txt"
if [ "$part" = "core" ] && [ -n "$own" ] && grep -q '^VERDICT: PASS' "$tmp/said.txt"; then
  rm -rf "$here/attempt-at-core"
  mkdir -p "$here/attempt-at-core"
  (cd "$yours" && for f in $files; do
    mkdir -p "$here/attempt-at-core/$(dirname "$f")"
    cp "$f" "$here/attempt-at-core/$f"
  done)
fi
rm -rf "$tmp"
exit 0
