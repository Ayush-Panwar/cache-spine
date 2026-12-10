#!/usr/bin/env bash
# Grades a rebuild of the core against its public behaviour: get, put, size, keys.
#
#   bash lab/u01/drill/grade.sh                 grades prep/drills/u01 (your rebuild)
#   bash lab/u01/drill/grade.sh some/folder     grades that folder
#
# The folder holds what you typed: models/ and services/, with services/Cache.java.
# It prints every check that passed, or the first one that did not, then one VERDICT line.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
target="${1:-$here/../../../../../../drills/u01}"
if [ ! -f "$target/services/Cache.java" ]; then
  echo "no services/Cache.java under $target"
  echo "VERDICT: FAIL  nothing to grade"
  exit 0
fi
target="$(cd "$target" && pwd)"
out="$(mktemp -d)"
files=$(find "$target" -name '*.java' -not -path '*/lab/*' -not -path '*/out/*')
if ! javac -nowarn -d "$out" $files "$here/Grade.java" 2> "$out/errors.txt"; then
  head -20 "$out/errors.txt"
  echo "VERDICT: FAIL  it does not compile"
  rm -rf "$out"
  exit 0
fi
java -cp "$out" Grade
rm -rf "$out"
exit 0
