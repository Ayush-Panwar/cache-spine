#!/usr/bin/env bash
# Runs everything the write-the-tests card quotes, once, each into lab/u16/runs/.
# Every recording ends in a VERDICT line. Nothing is timed.
#
#   bash lab/u16/run-all.sh        (from anywhere; it moves to the card folder itself)
#
# Writes: grade-reference.txt (the grader on the reference tests), grade-wrong.txt
# (the grader on the first-draft tests, its lines indented, and one line of this
# script's saying whether they were refused), and layers.txt (the reference tests
# one layer at a time: which broken caches each layer catches on its own).
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u16
R=$L/runs
rm -rf "$L/out" && mkdir -p "$R"

node $L/mutants/make.js > /dev/null || exit 1

bash $L/drill/grade.sh $L/reference > $R/grade-reference.txt 2>&1

{
  echo "the grader, on lab/u16/wrong:"
  bash $L/drill/grade.sh $L/wrong 2>&1 | sed 's/^/  | /'
} > $R/grade-wrong.txt
no=$(grep -c '^  | FAIL' $R/grade-wrong.txt)
all=$(grep -c '^  | \(ok  \|FAIL\)  m' $R/grade-wrong.txt)
if grep -q '^  | VERDICT: FAIL' $R/grade-wrong.txt; then
  echo "VERDICT: PASS  the grader refused the first-draft tests: $no of $all broken caches got past them" >> $R/grade-wrong.txt
else
  echo "VERDICT: FAIL  the grader accepted the first-draft tests" >> $R/grade-wrong.txt
fi

# the reference tests, one layer at a time
{
  echo "which broken cache does each layer of the reference tests catch, alone?"
  echo
  printf '%-4s %-58s %-6s %-6s %-6s\n' "" "the mistake" "edges" "replay" "random"
  for layer in edges replay random; do
    bash $L/drill/grade.sh $L/reference $layer > $L/out/layer-$layer.txt 2>&1
  done
  sum_e=0; sum_p=0; sum_r=0; rows=0
  while IFS="$(printf '\t')" read -r id file what; do
    [ -n "$id" ] || continue
    rows=$((rows + 1))
    e=no; p=no; r=no
    grep -q "^ok    $id caught" $L/out/layer-edges.txt && { e=yes; sum_e=$((sum_e + 1)); }
    grep -q "^ok    $id caught" $L/out/layer-replay.txt && { p=yes; sum_p=$((sum_p + 1)); }
    grep -q "^ok    $id caught" $L/out/layer-random.txt && { r=yes; sum_r=$((sum_r + 1)); }
    printf '%-4s %-58s %-6s %-6s %-6s\n' "$id" "$what" "$e" "$p" "$r"
  done < $L/mutants/LIST.tsv
  echo
  echo "caught of $rows: edges $sum_e, replay $sum_p, random $sum_r"
  if [ "$rows" = "7" ] && grep -q '^ok    the cache as it is' $L/out/layer-edges.txt \
     && grep -q '^ok    the cache as it is' $L/out/layer-replay.txt \
     && grep -q '^ok    the cache as it is' $L/out/layer-random.txt; then
    echo "VERDICT: PASS  every layer passes on the real cache; caught: edges $sum_e, replay $sum_p, random $sum_r"
  else
    echo "VERDICT: FAIL  a layer did not pass on the real cache"
  fi
} > $R/layers.txt
tail -1 $R/grade-reference.txt; tail -1 $R/grade-wrong.txt; tail -1 $R/layers.txt
