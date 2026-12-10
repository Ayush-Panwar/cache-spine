#!/usr/bin/env bash
# Grades the write-the-tests card. Your tests are one file, CacheTests.java, in the
# default package, with a main that exits 0 when every check passed and 1 otherwise.
#
#   bash lab/u16/drill/grade.sh              your tests: attempt/CacheTests.java
#   bash lab/u16/drill/grade.sh some/folder  any other folder holding CacheTests.java
#   bash lab/u16/drill/grade.sh folder edges pass one argument on to your main
#
# Your tests are run eight times: once on the cache in this folder, where they must
# pass, and once on each of the seven broken caches in lab/u16/mutants/, where they
# must fail. A broken cache your tests pass is a mistake they would not have caught.
#
# run-all.sh runs it on lab/u16/reference into lab/u16/runs/grade-reference.txt, on
# lab/u16/wrong inside lab/u16/runs/grade-wrong.txt, and once a layer for
# lab/u16/runs/layers.txt.
set -u
cd "$(dirname "$0")/../../.." || exit 1
A="${1:-attempt}"
ARG="${2:-}"
L=lab/u16
O="$L/out/grade-$(basename "$A")"
SEP=":"; case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) SEP=";";; esac
if [ ! -f "$A/CacheTests.java" ]; then
  echo "VERDICT: FAIL  there is no $A/CacheTests.java to grade"
  exit 0
fi
rm -rf "$O" && mkdir -p "$O/base" "$O/tests"
javac -nowarn -d "$O/base" \
  $(find models services strategies repository lab/oracle -name '*.java') || exit 0
javac -nowarn -cp "$O/base" -d "$O/tests" "$A"/*.java 2>&1 | head -40
if [ ! -f "$O/tests/CacheTests.class" ]; then
  echo "VERDICT: FAIL  $A/CacheTests.java does not compile against the cache"
  exit 0
fi
J="java -Dstdout.encoding=UTF-8"

$J -cp "$O/tests$SEP$O/base" CacheTests $ARG > "$O/real.txt" 2>&1
real=$?
if [ $real -eq 0 ]; then
  echo "ok    the cache as it is: your tests pass ($(tail -1 "$O/real.txt"))"
else
  echo "FAIL  the cache as it is: your tests fail on a cache that is right"
  sed 's/^/        /' "$O/real.txt" | head -8
fi

caught=0; total=0
while IFS="$(printf '\t')" read -r id file what; do
  [ -n "$id" ] || continue
  total=$((total + 1))
  mkdir -p "$O/$id"
  javac -nowarn -cp "$O/base" -d "$O/$id" "$L/mutants/$id/$file" || exit 0
  $J -cp "$O/$id$SEP$O/tests$SEP$O/base" CacheTests $ARG > "$O/$id.txt" 2>&1
  if [ $? -ne 0 ]; then
    caught=$((caught + 1))
    echo "ok    $id caught    $what"
  else
    echo "FAIL  $id SURVIVED  $what"
  fi
done < "$L/mutants/LIST.tsv"

if [ $real -eq 0 ] && [ $caught -eq $total ]; then
  echo "VERDICT: PASS  the tests pass on the cache and fail on $caught of $total broken ones"
else
  echo "VERDICT: FAIL  passes on the real cache: $([ $real -eq 0 ] && echo yes || echo no); broken caches caught: $caught of $total"
fi
exit 0
