#!/usr/bin/env bash
# Compiles and runs every stage in design/stages and design/final, once, and records what ran.
#
#   bash design/tools/run.sh              every stage, then final
#   bash design/tools/run.sh stage-03-expiry
#
# Per stage: compile everything; run Main, every other *Main at the root, and the oracle; write
# each output to lab/entries/<Name>.txt. Then print one line per stage. Nothing here stops on a
# difference: it prints what it saw.
set -u
cd "$(dirname "$0")/.." || exit 1
J="java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8"

one() {
  local dir="$1" name prev="$2" first="$3"
  name=$(basename "$dir")
  ( cd "$dir" || exit
    rm -rf out lab/entries && mkdir -p out lab/entries
    if ! javac -nowarn -d out $(find . -name '*.java' -not -path './out/*') > lab/entries/compile.txt 2>&1; then
      echo "$name  DOES NOT COMPILE  (see $dir/lab/entries/compile.txt)"; head -12 lab/entries/compile.txt | sed 's/^/    /'; exit
    fi
    echo "javac $(javac -version 2>&1): $(find . -name '*.java' -not -path './out/*' | wc -l) files, OK" > lab/entries/compile.txt
    entries=0; errors=""
    for f in Main.java $(ls *Main.java | grep -v '^Main\.java$' | sort); do
      n="${f%.java}"
      $J -cp out "$n" > "lab/entries/$n.txt" 2>&1 || errors="$errors $n"
      entries=$((entries + 1))
    done
    $J -cp out lab.oracle.RandomOps > lab/entries/oracle.txt 2>&1 || errors="$errors oracle"
    same=0; differ=""
    if [ -n "$prev" ]; then
      for old in "../$prev"/lab/entries/*Main.txt; do
        b=$(basename "$old")
        case "$b" in ThreadsMain.txt|*) ;; esac
        if cmp -s "$old" "lab/entries/$b"; then same=$((same + 1)); else differ="$differ ${b%.txt}"; fi
      done
    fi
    core="same as stage 1"
    [ -n "$first" ] && ! cmp -s "../$first/lab/entries/Main.txt" lab/entries/Main.txt && core="DIFFERS from stage 1"
    [ -z "$first" ] && core="recorded"
    printf '%-18s %2d java files  %2d entry files  core demo: %-16s  earlier entry files identical: %2d%s%s\n    %s\n' \
      "$name" "$(find . -name '*.java' -not -path './out/*' | wc -l)" "$entries" "$core" "$same" \
      "${differ:+  DIFFER:$differ}" "${errors:+  ERRORS:$errors}" "$(tail -1 lab/entries/oracle.txt)"
  )
}

if [ $# -gt 0 ]; then
  one "stages/$1" "" ""
  exit 0
fi
prev=""; first=""
for dir in stages/stage-*/; do
  dir="${dir%/}"
  one "$dir" "$prev" "$first"
  prev=$(basename "$dir"); [ -z "$first" ] && first="$prev"
done
( cd final && rm -rf out lab/entries && mkdir -p out lab/entries
  javac -nowarn -d out $(find . -name '*.java' -not -path './out/*') > lab/entries/compile.txt 2>&1 || { echo "final DOES NOT COMPILE"; exit; }
  echo "javac $(javac -version 2>&1): $(find . -name '*.java' -not -path './out/*' | wc -l) files, OK" > lab/entries/compile.txt
  for f in *Main.java; do n="${f%.java}"; $J -cp out "$n" > "lab/entries/$n.txt" 2>&1; done
  $J -cp out lab.oracle.RandomOps > lab/entries/oracle.txt 2>&1
  same=0; for f in lab/entries/*.txt; do b=$(basename "$f"); [ "$b" = compile.txt ] && continue; cmp -s "$f" "../stages/$prev/lab/entries/$b" && same=$((same + 1)); done
  printf '%-18s %2d java files  outputs identical to %s: %d of %d\n    %s\n' final "$(find . -name '*.java' -not -path './out/*' | wc -l)" "$prev" "$same" "$(ls lab/entries/*.txt | grep -vc compile)" "$(tail -1 lab/entries/oracle.txt)"
)
