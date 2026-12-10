#!/usr/bin/env bash
# Compiles and runs ONE stage, once. Seconds. This is the only code run a unit's session makes.
#
#   bash prep/stage.sh stage-03-expiry
#
# What it does, in order:
#   1. compiles the stage's product (everything outside lab/ and out/) with lab/oracle/
#   2. runs Main                      -> lab/entries/Main.txt
#   3. runs every other *Main.java at the stage root (one entry file per concern)
#                                     -> lab/entries/<Name>.txt
#   4. runs the oracle, if lab/oracle/RandomOps.java exists -> lab/entries/oracle.txt
#   5. runs the unit's own lab runner, if there is one (lab/uNN/run-all.sh)
#   6. records the diff against the previous stage (DIFF.json, DIFF.md)
#
# WARNINGS ONLY (learner ruling 2026-10-02: no verify, nothing blocks a unit). It prints
# "WARN ..." lines for the session to read and to copy into its report section:
#   - Main's output differs from stage 1's core demo
#   - an entry file carried from an earlier stage prints something else here than it did there
#   - the oracle's last line is not a passing VERDICT
#   - something did not compile or threw
# It always exits 0. It waits for nothing and stops nothing.
set -u
cd "$(dirname "$0")/code/stages" || exit 0
s="${1:-}"
if [ -z "$s" ] || [ ! -d "$s" ]; then
  echo "usage: bash prep/stage.sh stage-NN-name      (stages on disk: $(ls -d stage-*/ 2>/dev/null | tr -d '/' | tr '\n' ' '))"
  exit 0
fi
# The stage before, and stage 1, come from the fixed destination (CORRECTIONS T10): their recorded
# outputs in design/stages/<stage>/lab/entries. So a unit built in parallel never reads a stage
# another session is still building.
R=../../../../design/stages
prev=$(ls -d ../../../design/stages/stage-*/ 2>/dev/null | xargs -n1 basename | sort | awk -v s="$s" '$0==s{print p} {p=$0}')
first=$(ls -d ../../../design/stages/stage-*/ 2>/dev/null | xargs -n1 basename | sort | head -1)
warns=0
warn() { echo "WARN $*"; warns=$((warns + 1)); }

cd "$s" || exit 0
E=lab/entries
mkdir -p "$E"
rm -rf out && mkdir -p out

sources() {
  find . -name '*.java' -not -path './lab/*' -not -path './out/*'
  [ -d lab/oracle ] && find ./lab/oracle -name '*.java'
}
{
  echo "javac $(javac -version 2>&1)"
  echo "files compiled:"
  sources | sed 's|^\./||' | sort | sed 's|^|  |'
} > "$E/compile.txt"
if javac -d out -nowarn $(sources) 2>> "$E/compile.txt"; then
  echo "status: OK" >> "$E/compile.txt"
  echo "compiled $(sources | wc -l) files"
else
  echo "status: FAILED" >> "$E/compile.txt"
  warn "$s does not compile — see code/stages/$s/$E/compile.txt"
  tail -15 "$E/compile.txt" | sed 's/^/    /'
  echo "SUMMARY: $warns warning(s) (warnings never stop a unit; report the ones you leave)"
  exit 0
fi

J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp out"
for f in Main.java $(ls *Main.java 2>/dev/null | grep -v '^Main\.java$' | sort); do
  [ -f "$f" ] || { warn "$s has no $f at its root"; continue; }
  name="${f%.java}"
  $J "$name" > "$E/$name.txt" 2>&1 || warn "$name exited with an error — see $E/$name.txt"
  echo "ran $name ($(wc -l < "$E/$name.txt") lines)"
done

# The destination is fixed (CORRECTIONS T10): the stage must end as design/stages/<stage>/.
# Everything outside lab/uNN/ is compared; a difference is a warning, like every other check.
T="../../../../design/stages/$s"
if [ -d "$T" ]; then
  tfiles=$(cd "$T" && find . -name '*.java' -not -path './out/*' | sort)
  ufiles=$(find . -name '*.java' -not -path './out/*' -not -path './lab/u*' | sort)
  same=0
  for f in $tfiles; do
    if [ ! -f "$f" ]; then warn "the target has ${f#./} and this stage does not"
    elif ! cmp -s "$T/$f" "$f"; then warn "${f#./} differs from the target ($(diff "$T/$f" "$f" | grep -c '^[<>]') lines) — design/stages/$s/${f#./}"
    else same=$((same + 1)); fi
  done
  for f in $ufiles; do
    [ -f "$T/$f" ] || warn "${f#./} is not in the target (only lab/uNN/ may hold files of your own)"
  done
  echo "target: $same of $(echo "$tfiles" | wc -l) files identical to design/stages/$s"
else
  warn "no target for $s under design/stages"
fi

# The core demo is the same in every stage.
if [ "$s" != "$first" ] && [ -f "$R/$first/$E/Main.txt" ]; then
  cmp -s "$R/$first/$E/Main.txt" "$E/Main.txt" \
    || warn "Main prints something else here than in $first (the core demo should not change)"
fi
# Every entry file carried from the previous stage should print what it printed there, unless
# this stage meant to change it — then say so in the report and on the page.
if [ -n "$prev" ] && [ -d "$R/$prev/$E" ]; then
  for old in $R/$prev/$E/*Main.txt; do
    [ -f "$old" ] || continue
    name=$(basename "$old")
    [ "$name" = "Main.txt" ] && continue
    if [ ! -f "$E/$name" ]; then
      warn "${name%.txt} was an entry file in $prev and is missing here"
    elif ! cmp -s "$old" "$E/$name"; then
      warn "${name%.txt} prints something else here than in $prev ($(diff "$old" "$E/$name" | grep -c '^[<>]') lines differ)"
    fi
  done
fi

if [ -f lab/oracle/RandomOps.java ]; then
  $J lab.oracle.RandomOps > "$E/oracle.txt" 2>&1
  last=$(tail -1 "$E/oracle.txt")
  echo "oracle: $last"
  case "$last" in
    VERDICT:*PASS*) ;;
    *) warn "the oracle did not end in a passing VERDICT line — see $E/oracle.txt" ;;
  esac
else
  warn "$s has no lab/oracle/RandomOps.java (the invariant sheet's oracle)"
fi

for r in lab/u*/run-all.sh; do
  [ -f "$r" ] || continue
  if bash "$r" > "$E/$(basename "$(dirname "$r")")-run-all.txt" 2>&1; then
    echo "ran $r"
  else
    warn "$r ended with an error — see $E/$(basename "$(dirname "$r")")-run-all.txt"
  fi
done

(cd ../.. && node record-diff.js "$s" > /dev/null 2>&1) \
  && echo "recorded the diff against ${prev:-nothing (first stage)}" \
  || warn "record-diff.js could not record $s"

echo "SUMMARY: $warns warning(s) (warnings never stop a unit; report the ones you leave)"
exit 0
