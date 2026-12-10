#!/usr/bin/env bash
# Grades the two-hour key-value store round. Run it from anywhere:
#
#   bash lab/u24/drill/grade.sh               your answer: the folder attempt/
#   bash lab/u24/drill/grade.sh some/folder   any other folder
#
# Your folder needs Main.java, services/KeyValueStore.java and services/CommandLoop.java
# and whatever else you wrote for them. Every .java file in it is compiled with
# lab/u24/drill/Grade.java. The oracle calls only what was agreed on the page:
#
#   new KeyValueStore(Path dir, LongSupplier seconds)   size()  purge()  close()
#   new CommandLoop(KeyValueStore store)                String run(String line)
#   java Main dir                                       lines on stdin, replies on stdout
#
# It prints the hand-over list first (what is in the folder), then one block per
# requirement line, and ends in one VERDICT line. Nothing here reads how you built it.
set -u
cd "$(dirname "$0")/../../.." || exit 1
A="${1:-attempt}"
O="lab/u24/out/grade-$(basename "$A")"

has() { if [ "$1" -gt 0 ]; then echo "yes"; else echo "NO "; fi; }
echo "HAND-OVER: what is in $A (tick the rest of the list on the page)"
echo "  $(has "$(find "$A" -maxdepth 1 -name 'Main.java' | wc -l)")  the driver, Main.java, at the root"
echo "  $(has "$(find "$A" -maxdepth 1 -type d \( -name models -o -name services \) | wc -l)")  the role folders (models/, services/; repository/ once something is stored)"
echo "  $(has "$(find "$A" -iname '*Test*.java' | wc -l)")  tests ($(find "$A" -iname '*Test*.java' | wc -l | tr -d ' ') file(s) with Test in the name)"
readme=$(find "$A" -maxdepth 1 -iname 'README*' | head -1)
echo "  $(has "$([ -n "$readme" ] && wc -l < "$readme" || echo 0)")  a README ($([ -n "$readme" ] && wc -l < "$readme" | tr -d ' ' || echo 0) lines)"
echo
echo "THE ORACLE: one block per requirement line of the brief"
if [ ! -f "$A/services/KeyValueStore.java" ] || [ ! -f "$A/services/CommandLoop.java" ]; then
  echo "VERDICT: FAIL  $A has no services/KeyValueStore.java and services/CommandLoop.java to grade"
  exit 0
fi
rm -rf "$O" && mkdir -p "$O"
javac -nowarn -d "$O" $(find "$A" -name '*.java') lab/u24/drill/Grade.java 2>&1 | head -40
if [ ! -f "$O/Grade.class" ]; then
  echo "VERDICT: FAIL  $A does not compile against the oracle (the calls it makes are at the top of this script)"
  exit 0
fi
java -Dstdout.encoding=UTF-8 -cp "$O" Grade
rm -rf "$O"
exit 0
