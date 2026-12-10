#!/usr/bin/env bash
# Compiles and runs every program of unit twelve's lab, once, each into lab/u12/runs/.
# Every recording ends in a VERDICT line. Nothing here is timed: the programs count.
#
#   bash lab/u12/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u12
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the five steps, in order: each is the cache as it stood at that step, and its run
$J lab.u12.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u12.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u12.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u12.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u12.steps.s5.Run > $R/s5.txt 2>&1

# step 5's cache and builder are the stage's: each pair differs in its package line only
d=$(diff services/Cache.java $L/steps/s5/Cache.java | grep -c '^[<>]')
e=$(diff services/CacheBuilder.java $L/steps/s5/CacheBuilder.java | grep -c '^[<>]')
if [ "$d" = "2" ] && [ "$e" = "2" ]; then
  echo "VERDICT: PASS  steps/s5 against services/: Cache.java $d lines, CacheBuilder.java $e, the package" > $R/s5-is-the-stage.txt
else
  echo "VERDICT: FAIL  step 5 and services/ differ in $d lines of Cache.java and $e of CacheBuilder.java" > $R/s5-is-the-stage.txt
fi

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
# WrappersMain is a file of the fixed destination and its lines are long: folded here
# at 92 columns, a continuation four spaces further in, so a page can show them
$J WrappersMain 2>&1 | awk '{
  lead = match($0, /[^ ]/) - 1; if (lead < 0) lead = 0
  indent = sprintf("%" (lead + 4) "s", "")
  while (length($0) > 92) {
    cut = 92; while (cut > length(indent) + 1 && substr($0, cut, 1) != " ") cut--
    if (cut <= length(indent) + 1) cut = 92
    print substr($0, 1, cut - 1); rest = substr($0, cut); sub(/^ +/, "", rest)
    $0 = indent rest
  }
  print }' > $R/wrappers.txt
if [ "$(grep -c 'keys \[' $R/wrappers.txt)" = "11" ] && grep -q 'rejected 3' $R/wrappers.txt \
  && grep -q 'built without pinning' $R/wrappers.txt; then
  echo "VERDICT: PASS  WrappersMain ran to its end: 11 lines of keys; both orders rejected 3" >> $R/wrappers.txt
else
  echo "VERDICT: FAIL  WrappersMain did not print what the page says" >> $R/wrappers.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# the meetings with the earlier concerns, the two wrong versions, the recordings the
# stepper reads, and what the sketch's width buys
$J lab.u12.drivers.Interactions > $R/interactions.txt 2>&1
$J lab.u12.drivers.WrongRun > $R/wrong.txt 2>&1
$J lab.u12.drivers.Trace > $R/trace.txt 2>&1
$J lab.u12.drivers.Sketch > $R/sketch.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the twenty-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# and the twenty-minute rep's grader on the stage as it stands, with no such rule in
# it: where the rep starts. The grader's own last line says FAIL there, which is the
# point, so the recording's verdict is about whether that is what it said. The
# compiler's lines are kept without the temporary folder they name.
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb\.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  no PriorityPolicy yet, so the checks do not compile: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no PriorityPolicy" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
