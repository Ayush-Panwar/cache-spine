#!/usr/bin/env bash
# Compiles and runs every program of unit thirteen's lab, once, each into
# lab/u13/runs/. Every recording ends in a VERDICT line. Nothing here is timed: the
# programs count.
#
#   bash lab/u13/run-all.sh        (from anywhere; it moves to the stage root itself)
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u13
R=$L/runs
O=$L/out
rm -rf "$O" && mkdir -p "$O" "$R"

javac -nowarn -d "$O" *Main.java \
  $(find models services strategies repository lab/oracle -name '*.java') \
  $(find $L/steps $L/drivers $L/wrong -name '*.java') || exit 1

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp $O"

# the six steps, in order
$J lab.u13.steps.s1.Run > $R/s1.txt 2>&1
$J lab.u13.steps.s2.Run > $R/s2.txt 2>&1
$J lab.u13.steps.s3.Run > $R/s3.txt 2>&1
$J lab.u13.steps.s4.Run > $R/s4.txt 2>&1
$J lab.u13.steps.s5.Run > $R/s5.txt 2>&1
$J lab.u13.steps.s6.Run > $R/s6.txt 2>&1

# step 2's builder is the stage's builder: the two files differ in their package line
# only. And step 1's is unit twelve's, from the fixed destination, the same way.
d=$(diff services/CacheBuilder.java $L/steps/s2/CacheBuilder.java | grep -c '^[<>]')
e=$(diff ../../../../design/stages/stage-12-wrappers/services/CacheBuilder.java $L/steps/s1/CacheBuilder.java | grep -c '^[<>]')
if [ "$d" = "2" ] && [ "$e" = "2" ]; then
  echo "VERDICT: PASS  the step builders are the stage's and unit twelve's; $d lines differ, the package" > $R/s2-is-the-stage.txt
else
  echo "VERDICT: FAIL  step 2's builder differs from the stage's in $d lines, step 1's from unit twelve's in $e" > $R/s2-is-the-stage.txt
fi

# the product: Main against what stage 1's Main printed (the recording in the fixed
# destination), the concern's own entry file, the oracle
$J Main > $R/main.txt 2>&1
if cmp -s $R/main.txt ../../../../design/stages/stage-01-core/lab/entries/Main.txt; then
  echo "VERDICT: PASS  Main prints, byte for byte, the $(grep -c . $R/main.txt) lines it printed in stage 1" >> $R/main.txt
else
  echo "VERDICT: FAIL  Main prints something else than in stage 1" >> $R/main.txt
fi
$J AssemblyMain > $R/assembly.txt 2>&1
if [ "$(grep -c '^  .*: .*needs a\|^  .*nothing is ever evicted' $R/assembly.txt)" = "3" ] \
   && grep -q 'the same cache: true' $R/assembly.txt \
   && [ "$(grep -c 'ERR' $R/assembly.txt)" = "2" ]; then
  echo "VERDICT: PASS  AssemblyMain: 3 configurations refused, 1 cache for one name, 2 error lines" >> $R/assembly.txt
else
  echo "VERDICT: FAIL  AssemblyMain did not print what the page says" >> $R/assembly.txt
fi
$J lab.oracle.RandomOps > $R/oracle.txt 2>&1

# every earlier entry file, on this stage, against what it printed in unit twelve's
same=0; differ=0
for old in ../../../../design/stages/stage-12-wrappers/lab/entries/*Main.txt; do
  name=$(basename "$old" .txt)
  [ "$name" = "Main" ] && continue
  if $J "$name" 2>&1 | cmp -s - "$old"; then same=$((same + 1)); else differ=$((differ + 1)); echo "  $name prints something else here" ; fi
done > $R/tower.txt
echo "the earlier entry files, run on this stage: $same print what they printed before, $differ differ" >> $R/tower.txt
if [ "$differ" = "0" ] && [ "$same" = "11" ]; then
  echo "VERDICT: PASS  $same of $same earlier entry files print, byte for byte, what they printed before" >> $R/tower.txt
else
  echo "VERDICT: FAIL  $differ earlier entry files changed their output ($same did not)" >> $R/tower.txt
fi

# every concern on in one cache; the two orders of the wrappers; the recording the
# stepper reads; what each of the fifteen stages cost
$J lab.u13.drivers.AllOn > $R/allon.txt 2>&1
$J lab.u13.drivers.Order > $R/order.txt 2>&1
$J lab.u13.drivers.Trace > $R/trace.txt 2>&1
node $L/drivers/cost.js > $R/cost.txt 2>&1

# the two graders, each on its reference answer: the rebuild on this stage's own
# product files, the fifteen-minute rep on the same files with drill/reference laid over
bash $L/drill/grade.sh . > $R/grade-reference.txt 2>&1
bash $L/drill/absorb.sh . $L/drill/reference > $R/absorb-reference.txt 2>&1
# the rebuild's grader on where the rebuild starts: unit twelve's stage. Its own last
# line says FAIL there, which is the point; this recording's verdict is about whether
# that is what it said. The compiler's lines are kept without the temporary folder.
bash $L/drill/grade.sh ../../../../design/stages/stage-12-wrappers 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Grade\.java/Grade.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/grade-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/grade-before.txt; then
  echo "VERDICT: PASS  unit twelve's stage does not compile against the checks: no manager, no loop" >> $R/grade-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse unit twelve's stage" >> $R/grade-before.txt
fi
# and the fifteen-minute rep's grader on this stage as it stands
bash $L/drill/absorb.sh . 2>&1 | grep -E 'error:|errors?$|^VERDICT' \
  | sed 's/^.*Absorb\.java/Absorb.java/; s/^VERDICT: FAIL/the grader: FAIL/' > $R/absorb-before.txt
if grep -q '^the grader: FAIL  it does not compile' $R/absorb-before.txt; then
  echo "VERDICT: PASS  with no TenantCaches in the stage the checks do not compile: the rep starts here" >> $R/absorb-before.txt
else
  echo "VERDICT: FAIL  the grader did not refuse a stage that has no TenantCaches" >> $R/absorb-before.txt
fi

tail -q -n 1 $R/*.txt
