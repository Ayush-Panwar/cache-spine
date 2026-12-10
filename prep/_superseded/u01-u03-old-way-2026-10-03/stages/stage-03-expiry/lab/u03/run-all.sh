#!/usr/bin/env bash
# Runs everything unit three's page quotes. Each line below names the program and the
# file its output goes to; nothing on the page is typed.
#
#   bash lab/u03/run-all.sh        (from the stage folder; stage.sh calls it too)
#
# Counts and ticks only, never wall time, so every recording is the same on every run.
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u03
R=$L/runs
B=$L/before          # stage 2's product and its recordings, as this unit found them
mkdir -p "$R"
rm -rf out/u03 && mkdir -p out/u03
JC="javac -nowarn"
J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp"
E1=$L/steps/s1/models/Entry.java       # the entry with a deadline, steps 1 to 4
count() { diff "$1" "$2" | grep -c "$3"; }

# s1: a deadline read off the machine's clock. Stage 2's rules, not edited.
$JC -d out/u03/s1 $E1 $L/steps/s1/services/Cache.java $B/strategies/*.java \
  $L/steps/s1/Run.java || exit 1
$J out/u03/s1 lab.u03.steps.s1.Run > "$R/s1.txt" 2>&1

# s2: the clock handed in; then a read of an entry that is dead
$JC -d out/u03/s2 $E1 $L/steps/s2/services/Cache.java $B/strategies/*.java \
  $L/steps/s2/*.java || exit 1
$J out/u03/s2 lab.u03.steps.s2.Ticks > "$R/s2-ticks.txt" 2>&1
$J out/u03/s2 lab.u03.steps.s2.Dead  > "$R/s2-dead.txt" 2>&1

# s3: the expired entry leaves the map, and only the map. The sheet is asked.
$JC -d out/u03/s3 $E1 $L/steps/s3/services/Cache.java $B/strategies/*.java \
  lab/oracle/Invariants.java $L/steps/s3/Run.java || exit 1
$J out/u03/s3 lab.u03.steps.s3.Run lru breaks > "$R/s3.txt" 2>&1

# s4: remove on the seam. First with the quickest remove in each rule (s4/strategies),
# then with the rules of the finished stage. Step 4's cache both times.
SEAM="strategies/EvictionPolicy.java strategies/LruPolicy.java strategies/Policies.java"
S4RUNS="$L/steps/s3/Run.java $L/steps/s4/*.java lab/oracle/Invariants.java"
$JC -d out/u03/s4n $E1 $L/steps/s4/services/Cache.java $SEAM \
  $L/steps/s4/strategies/*.java $S4RUNS || exit 1
$JC -d out/u03/s4p $E1 $L/steps/s4/services/Cache.java strategies/*.java \
  $S4RUNS $L/steps/s5/Before.java $L/steps/s6/Before.java || exit 1
$J out/u03/s4p lab.u03.steps.s3.Run lru holds > "$R/s4-lru.txt" 2>&1
$J out/u03/s4n lab.u03.steps.s4.Fifo walk   > "$R/s4-fifo-queue.txt" 2>&1
$J out/u03/s4p lab.u03.steps.s4.Fifo lookup > "$R/s4-fifo-set.txt" 2>&1
$J out/u03/s4n lab.u03.steps.s4.Lfu throws  > "$R/s4-lfu-naive.txt" 2>&1
$J out/u03/s4p lab.u03.steps.s4.Lfu evicts  > "$R/s4-lfu.txt" 2>&1
$J out/u03/s4n lab.u03.steps.s4.Clock over  > "$R/s4-clock-naive.txt" 2>&1
$J out/u03/s4p lab.u03.steps.s4.Clock holds > "$R/s4-clock.txt" 2>&1
{
  echo "what one more hook cost, per file (diff against stage 2, counted):"
  for f in EvictionPolicy LruPolicy FifoPolicy LfuPolicy ClockPolicy; do
    printf '  strategies/%-20s %3s lines out, %3s lines in\n' "$f.java:" \
      "$(count $B/strategies/$f.java strategies/$f.java '^<')" \
      "$(count $B/strategies/$f.java strategies/$f.java '^>')"
  done
  touched=0
  for f in EvictionPolicy LruPolicy FifoPolicy LfuPolicy ClockPolicy; do
    cmp -s $B/strategies/$f.java strategies/$f.java || touched=$((touched + 1))
  done
  echo "  files of strategies/ that changed for the hook: $touched"
  [ "$touched" -eq 5 ] && echo "VERDICT: PASS the interface and all four rules changed" \
    || echo "VERDICT: FAIL not every rule changed"
} > "$R/s4-cost.txt"
$J out/u03/s4p lab.u03.steps.s5.Before    > "$R/s5-before.txt" 2>&1
$J out/u03/s4p lab.u03.steps.s6.Before    > "$R/s6-before.txt" 2>&1

# from here on the steps run on the finished product
PRODUCT="models/*.java services/*.java strategies/*.java"
AFTER="$L/steps/s5/After.java $L/steps/s5/Stale.java $L/steps/s5/Sweep.java \
  $L/steps/s6/After.java $L/steps/s7/Run.java $L/drivers/Trace.java"
$JC -d out/u03/p Main.java RulesMain.java ExpiryMain.java $PRODUCT lab/oracle/*.java \
  $AFTER || exit 1
P="$J out/u03/p"
$P lab.u03.steps.s5.After  > "$R/s5-after.txt" 2>&1
$P lab.u03.steps.s5.Stale kept > "$R/s5-stale.txt" 2>&1
$P lab.u03.steps.s5.Sweep  > "$R/s5-sweep.txt" 2>&1
$P lab.u03.steps.s6.After  > "$R/s6-after.txt" 2>&1
$P lab.u03.steps.s7.Run    > "$R/s7.txt" 2>&1
$P lab.u03.drivers.Trace write  > "$R/trace-write.json" 2>&1
$P lab.u03.drivers.Trace access > "$R/trace-access.json" 2>&1
$P Main       > "$R/main.txt" 2>&1 || true
$P RulesMain  > "$R/rules-main.txt" 2>&1 || true
$P ExpiryMain > "$R/expiry-main.txt" 2>&1 || true
{
  echo "the two earlier entry files, run on this stage, against stage 2's recordings:"
  echo "  Main:      $(wc -l < $R/main.txt | tr -d ' ') lines printed, $(count $B/Main.txt $R/main.txt '^[<>]') differ"
  echo "  RulesMain: $(wc -l < $R/rules-main.txt | tr -d ' ') lines printed, $(count $B/RulesMain.txt $R/rules-main.txt '^[<>]') differ"
  cmp -s $B/Main.txt $R/main.txt && cmp -s $B/RulesMain.txt $R/rules-main.txt \
    && echo "VERDICT: PASS both print what they printed in stage 2" \
    || echo "VERDICT: FAIL an earlier entry file prints something else"
} > "$R/main-same.txt"

# one wrong version, as a teaching run: a sweep that believes every pair in the heap
$JC -d out/u03/wrong models/*.java strategies/*.java $L/wrong/services/Cache.java \
  lab/oracle/*.java $L/steps/s5/Stale.java || exit 1
$J out/u03/wrong lab.u03.steps.s5.Stale lost > "$R/s5-stale-wrong.txt" 2>&1
$J out/u03/wrong lab.oracle.RandomOps   > "$R/oracle-on-wrong.txt" 2>&1

# the two graders, on the reference: what a pass looks like
bash $L/drill/grade.sh . > "$R/grader-on-reference.txt" 2>&1
rm -rf out/u03/absorb && mkdir -p out/u03/absorb
cp -r models services strategies out/u03/absorb/
cp $L/drill/answer/services/Cache.java out/u03/absorb/services/Cache.java
bash $L/drill/absorb.sh out/u03/absorb > "$R/absorb-on-reference.txt" 2>&1
exit 0
