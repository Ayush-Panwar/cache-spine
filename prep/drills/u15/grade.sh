#!/usr/bin/env bash
# Grades one card. It compiles the .java files of your folder (not its lab/, out/ or
# drill/, and not its *Main.java) together with the card's checks, and runs them.
#
#   bash prep/drills/u15/grade.sh c11-scan                 your folder: yours/c11-scan
#   bash prep/drills/u15/grade.sh c11-scan some/folder     any other folder
#
# The cards: c11-scan c12-count c13-asof c35-nth c36-querykey c37-subkeys c30-storage
# A third argument is a folder whose files are laid over yours before compiling;
# run-all.sh uses it to grade each card's wrong version.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
card="${1:-}"
if [ -z "$card" ] || [ ! -f "$here/$card/drill/Check.java" ]; then
  echo "usage: bash prep/drills/u15/grade.sh <card> [folder]"
  echo "VERDICT: FAIL  no such card"
  exit 0
fi
yours="${2:-$here/yours/$card}"
over="${3:-}"
if [ ! -d "$yours" ]; then
  echo "no folder $yours  (bash prep/drills/u15/start.sh $card makes it)"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
yours="$(cd "$yours" && pwd)"
tmp="$(mktemp -d)"
mkdir -p "$tmp/src"
(cd "$yours" && find . -name '*.java' -not -path './lab/*' -not -path './out/*' \
  -not -path './drill/*' -not -name '*Main.java' | while read -r f; do
    mkdir -p "$tmp/src/$(dirname "$f")" && cp "$f" "$tmp/src/$f"
  done)
[ -n "$over" ] && [ -d "$over" ] && cp -r "$over"/. "$tmp/src/"
cp "$here/$card/drill/Check.java" "$tmp/src/Check.java"
if ! (cd "$tmp/src" && javac -nowarn -d "$tmp/out" $(find . -name '*.java')) 2>&1; then
  echo "VERDICT: FAIL  it does not compile against the checks"
  rm -rf "$tmp"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$tmp/out" Check
rm -rf "$tmp"
exit 0
