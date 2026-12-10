#!/usr/bin/env bash
# Runs everything unit two's page quotes. Each line below names the program and the
# file its output goes to; nothing on the page is typed.
#
#   bash lab/u02/run-all.sh        (from the stage folder; stage.sh calls it too)
#
# Counts only, never wall time, so every recording is the same on every run.
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u02
R=$L/runs
B=$L/before          # stage 1's product and its two recordings, as this unit found them
mkdir -p "$R"
rm -rf out/u02 && mkdir -p out/u02
JC="javac -nowarn"
J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp"
S2="$L/steps/s2/models/*.java $L/steps/s2/services/*.java $L/steps/s2/strategies/*.java"
PRODUCT="models/*.java services/*.java strategies/*.java"
count() { diff "$1" "$2" | grep -c "$3"; }

# s1: a second rule by a flag inside stage 1's Cache, and what that cost in Cache.java
$JC -d out/u02/s1 $B/models/*.java $L/steps/s1/services/Cache.java $L/steps/s1/Run.java \
  || exit 1
$J out/u02/s1 lab.u02.steps.s1.Run > "$R/s1.txt" 2>&1
{
  echo "services/Cache.java, stage 1 against step 1 (diff, counted):"
  echo "  lines rewritten in place: $(count $B/services/Cache.java $L/steps/s1/services/Cache.java '^<')"
  echo "  lines in step 1 that are new or rewritten: $(count $B/services/Cache.java $L/steps/s1/services/Cache.java '^>')"
  places=$(diff $B/services/Cache.java $L/steps/s1/services/Cache.java | grep -c '^[0-9]')
  echo "  places in the file that changed: $places"
  [ "$places" -gt 0 ] && echo "VERDICT: PASS the second rule could not be added without editing Cache.java" \
    || echo "VERDICT: FAIL Cache.java did not change"
} > "$R/s1-cost.txt"

# s2: the list moved out behind an interface. Stage 1's own Main and oracle, not
# edited, are compiled against it and compared with what they printed in stage 1.
$JC -d out/u02/s2 $S2 $B/Main.java $B/lab/oracle/*.java || exit 1
$J out/u02/s2 Main > out/u02/s2-main.txt 2>&1
$J out/u02/s2 lab.oracle.RandomOps > out/u02/s2-oracle.txt 2>&1
{
  echo "stage 1's Main.java, not edited, compiled against the extracted cache:"
  echo "  lines printed: $(wc -l < out/u02/s2-main.txt | tr -d ' ')"
  echo "  lines that differ from stage 1's recording: $(count $B/Main.txt out/u02/s2-main.txt '^[<>]')"
  echo "stage 1's oracle, not edited, compiled against the extracted cache:"
  echo "  lines printed: $(wc -l < out/u02/s2-oracle.txt | tr -d ' ')"
  echo "  lines that differ from stage 1's recording: $(count $B/oracle.txt out/u02/s2-oracle.txt '^[<>]')"
  echo "  its last line:"
  echo "  $(tail -1 out/u02/s2-oracle.txt)"
  cmp -s $B/Main.txt out/u02/s2-main.txt && cmp -s $B/oracle.txt out/u02/s2-oracle.txt \
    && echo "VERDICT: PASS both print what they printed in stage 1" \
    || echo "VERDICT: FAIL the extraction changed what stage 1's programs print"
} > "$R/s2-same.txt"
{
  echo "lines, counted with wc:"
  echo "  stage 1  services/Cache.java            $(wc -l < $B/services/Cache.java | tr -d ' ')"
  echo "  stage 1  models/Entry.java              $(wc -l < $B/models/Entry.java | tr -d ' ')"
  echo "  step 2   services/Cache.java            $(wc -l < $L/steps/s2/services/Cache.java | tr -d ' ')"
  echo "  step 2   models/Entry.java              $(wc -l < $L/steps/s2/models/Entry.java | tr -d ' ')"
  echo "  step 2   strategies/EvictionPolicy.java $(wc -l < $L/steps/s2/strategies/EvictionPolicy.java | tr -d ' ')"
  echo "  step 2   strategies/LruPolicy.java      $(wc -l < $L/steps/s2/strategies/LruPolicy.java | tr -d ' ')"
  echo "  before: $(cat $B/services/Cache.java $B/models/Entry.java | wc -l | tr -d ' ') lines in 2 files"
  echo "  after:  $(cat $L/steps/s2/*/*.java | wc -l | tr -d ' ') lines in 4 files"
  if grep -q "private void unlink" $L/steps/s2/strategies/LruPolicy.java \
    && ! grep -q "unlink" $L/steps/s2/services/Cache.java; then
    echo "VERDICT: PASS the list code is in LruPolicy and no longer in Cache"
  else
    echo "VERDICT: FAIL the list code is not where the page says"
  fi
} > "$R/s2-moved.txt"

# s3: FIFO as one new file beside step 2's files, which are compiled as they stand
$JC -d out/u02/s3 $S2 $L/steps/s3/strategies/FifoPolicy.java $L/steps/s3/Run.java \
  || exit 1
$J out/u02/s3 lab.u02.steps.s3.Run > "$R/s3.txt" 2>&1

# s4: a rule the one-hook seam cannot carry; then the same scripts on the finished seam
$JC -d out/u02/s4a $S2 $L/steps/s3/strategies/FifoPolicy.java $L/steps/s4/Before.java \
  || exit 1
$J out/u02/s4a lab.u02.steps.s4.Before > "$R/s4-before.txt" 2>&1
{
  echo "what splitting onUse into onRead and onWrite touched (diff, counted):"
  for f in strategies/EvictionPolicy.java strategies/LruPolicy.java; do
    echo "  $f: $(count $L/steps/s2/$f $f '^<') lines out, $(count $L/steps/s2/$f $f '^>') lines in"
  done
  f=strategies/FifoPolicy.java
  echo "  $f: $(count $L/steps/s3/$f $f '^<') lines out, $(count $L/steps/s3/$f $f '^>') lines in"
  echo "  services/Cache.java: $(grep -c 'policy.onUse' $L/steps/s2/services/Cache.java) calls renamed, one to onRead and one to onWrite"
  grep -q "onUse" strategies/*.java services/*.java \
    && echo "VERDICT: FAIL onUse is still in the product" \
    || echo "VERDICT: PASS no onUse is left in the product; every rule has both hooks"
} > "$R/s4-cost.txt"

# from here on the steps run on the finished product
$JC -d out/u02/p Main.java RulesMain.java $PRODUCT lab/oracle/*.java \
  $L/steps/s4/LrmPolicy.java $L/steps/s4/After.java $L/steps/s5/Run.java \
  $L/steps/s6/Run.java $L/drivers/*.java || exit 1
P="$J out/u02/p"
$P lab.u02.steps.s4.After > "$R/s4-after.txt" 2>&1
$P lab.u02.steps.s5.Run   > "$R/s5.txt" 2>&1
$P lab.u02.steps.s6.Run   > "$R/s6.txt" 2>&1
$P lab.u02.drivers.Trace lru    > "$R/trace-lru.json" 2>&1
$P lab.u02.drivers.Trace fifo   > "$R/trace-fifo.json" 2>&1
$P lab.u02.drivers.Trace lfu    > "$R/trace-lfu.json" 2>&1
$P lab.u02.drivers.Trace clock  > "$R/trace-clock.json" 2>&1
$P lab.u02.drivers.Trace switch > "$R/trace-switch.json" 2>&1
$P Main      > "$R/main.txt" 2>&1 || true
$P RulesMain > "$R/rules-main.txt" 2>&1 || true
{
  echo "Main.java of this stage, run, against stage 1's recording of Main:"
  echo "  lines printed: $(wc -l < $R/main.txt | tr -d ' ')"
  echo "  lines that differ: $(count $B/Main.txt $R/main.txt '^[<>]')"
  cmp -s $B/Main.txt $R/main.txt \
    && echo "VERDICT: PASS the core demo prints what it printed in stage 1" \
    || echo "VERDICT: FAIL the core demo prints something else"
} > "$R/main-same.txt"

# s7: one wrong version, as a teaching run: a switch that only swaps the field
$JC -d out/u02/wrong models/*.java strategies/*.java $L/wrong/services/Cache.java \
  lab/oracle/*.java $L/steps/s7/Run.java || exit 1
$J out/u02/wrong lab.u02.steps.s7.Run > "$R/s7-wrong.txt" 2>&1
$J out/u02/wrong lab.oracle.RandomOps > "$R/oracle-on-wrong.txt" 2>&1

# the two graders, on the reference: what a pass looks like
bash lab/u02/drill/grade.sh . > "$R/grader-on-reference.txt" 2>&1
rm -rf out/u02/absorb && mkdir -p out/u02/absorb
cp -r models services strategies out/u02/absorb/
cp $L/drill/answer/strategies/*.java out/u02/absorb/strategies/
bash lab/u02/drill/absorb.sh out/u02/absorb > "$R/absorb-on-reference.txt" 2>&1
exit 0
