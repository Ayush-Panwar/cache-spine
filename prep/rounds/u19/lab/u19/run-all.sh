#!/usr/bin/env bash
# Makes every recording of the dependency round again, into lab/u19/runs/.
#
#   bash lab/u19/run-all.sh
#
#   demo-model.txt    lab/u19/model/Main.java, the model answer's own demo
#   grade-model.txt   lab/u19/drill/Grade.java on lab/u19/model
#   grade-wrong.txt   lab/u19/drill/Grade.java on the model with ONE file replaced by
#                     lab/u19/wrong/models/DependencyGraph.java; this script adds the
#                     last line, which says whether the oracle refused it
#   on-the-stack.txt  lab/u19/drivers/OnTheStack.java, compiled with the finished cache
#                     as it stands in design/final (read there, never copied or changed)
# Every recording ends in one VERDICT line.
set -u
cd "$(dirname "$0")/../.." || exit 1
L=lab/u19
R=$L/runs
F=../../../design/final
mkdir -p "$R"

O=$L/out/model
rm -rf "$O" && mkdir -p "$O"
javac -nowarn -d "$O" $(find $L/model -name '*.java') 2>&1 | head -20
java -Dstdout.encoding=UTF-8 -cp "$O" Main > "$R/demo-model.txt"

bash $L/drill/grade.sh $L/model > "$R/grade-model.txt"

W=$L/out/wrong-whole
rm -rf "$W" && mkdir -p "$W"
cp -r $L/model/. "$W/"
cp $L/wrong/models/DependencyGraph.java "$W/models/DependencyGraph.java"
{
  echo "The oracle on the model answer with models/DependencyGraph.java replaced by"
  echo "lab/u19/wrong/models/DependencyGraph.java (its cycle test looks one edge up):"
  bash $L/drill/grade.sh "$W" | sed 's/^/  | /'
} > "$R/grade-wrong.txt"
if grep -q '^  | VERDICT: FAIL' "$R/grade-wrong.txt" \
  && grep -A1 '^  |   R3 ' "$R/grade-wrong.txt" | grep -q 'FAIL'; then
  echo "VERDICT: PASS  the oracle refused the wrong version, at R3" >> "$R/grade-wrong.txt"
else
  echo "VERDICT: FAIL  the oracle did not refuse the wrong version at R3" >> "$R/grade-wrong.txt"
fi

S=$L/out/stack
rm -rf "$S" && mkdir -p "$S"
javac -nowarn -d "$S" \
  $(find $F/models $F/services $F/strategies $F/repository -name '*.java') \
  $L/drivers/OnTheStack.java 2>&1 | head -20
java -Dstdout.encoding=UTF-8 -cp "$S" OnTheStack > "$R/on-the-stack.txt"

for f in demo-model grade-model grade-wrong on-the-stack; do
  printf '%-18s %s\n' "$f.txt" "$(grep '^VERDICT' "$R/$f.txt" | tail -1)"
done
rm -rf $L/out
exit 0
