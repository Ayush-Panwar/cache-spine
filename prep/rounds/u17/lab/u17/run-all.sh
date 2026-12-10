#!/usr/bin/env bash
# Re-makes every recording the page of unit 17 quotes, into runs/. Each one ends in a
# VERDICT line. Run from anywhere:  bash prep/rounds/u17/lab/u17/run-all.sh
#
# Each line below names the program first and the recording it makes last.
set -u
cd "$(dirname "$0")/../.." || exit 1
mkdir -p runs
tmp="$(mktemp -d)"
javac -version > runs/compile.txt 2>&1

entry() {     # entry <program> <folder> <recording>: the folder's Main, an audit
  if (cd "$2" && javac -nowarn -d "$tmp/$3" $(find . -name '*.java')) >> runs/compile.txt 2>&1
  then java -Dstdout.encoding=UTF-8 -cp "$tmp/$3" Main > "runs/$3"
  else echo "VERDICT: FAIL  $2 does not compile" > "runs/$3"; fi
}
grade() {     # grade <program> <part> <folder> <recording>: the oracle on an answer
  bash grade.sh "$2" "$3" > "runs/$4" 2>&1
}
refused() {   # refused <program> <part> <folder> <recording>: the oracle on a wrong
  # answer. The recording passes when the oracle refuses the answer.
  bash grade.sh "$2" "$3" 2>&1 | sed 's/^VERDICT: /the oracle said: /' > "runs/$4"
  if grep -q '^the oracle said: FAIL' "runs/$4"
  then echo "VERDICT: PASS  the oracle refused $3" >> "runs/$4"
  else echo "VERDICT: FAIL  the oracle let $3 through" >> "runs/$4"; fi
}

entry   model.at30.Main    model/at30  main-at30.txt
entry   model.at45.Main    model/at45  main-at45.txt
grade   grader.GradeCore   core  model/at30  grade-core-model.txt
grade   grader.GradeTwist  twist model/at45  grade-twist-model.txt
refused grader.GradeCore   core  wrong/core  grade-core-wrong.txt
refused grader.GradeTwist  twist wrong/twist grade-twist-wrong.txt

# lab.Trace prints runs/trace.txt and writes runs/trace-lru.json, runs/trace-lfu.json
if (cd model/at45 && javac -nowarn -d "$tmp/trace" \
    $(find . -name '*.java' -not -name 'Main.java') ../../lab/Trace.java) >> runs/compile.txt 2>&1
then java -Dstdout.encoding=UTF-8 -cp "$tmp/trace" Trace > runs/trace.txt
else echo "VERDICT: FAIL  the trace does not compile" > runs/trace.txt; fi

node record.js > /dev/null    # writes runs/twist-cost.txt and each folder's DIFF.json
echo "compiled: every folder above, by the javac named on the first line" >> runs/compile.txt

rm -rf "$tmp"
for f in runs/*.txt; do
  printf '%-32s %s\n' "$f" "$(grep '^VERDICT' "$f" | tail -1)"
done
