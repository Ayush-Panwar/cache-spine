#!/usr/bin/env bash
# Grades a rebuild of the core: compiles YOUR tree with this stage's oracle and runs it.
#
#   bash lab/u01/drill/grade.sh              grades lab/u01/drill/attempt/
#   bash lab/u01/drill/grade.sh <folder>     grades any folder laid out the same way
#
# The folder holds what you would hand over: Main.java, models/, services/, strategies/.
# The oracle needs only two things from it:
#   services.Cache<K, V>   new Cache<>(capacity), get, put, size, audit()
#   models.Audit<K>        capacity(), indexKeys(), ruleKeysColdFirst()
# Everything else (what the rule is called, how it keeps its order) is yours.
set -u
cd "$(dirname "$0")/../../.." || exit 1
TARGET="${1:-lab/u01/drill/attempt}"
WORK=$(mktemp -d 2>/dev/null || mktemp -d -t grade)
trap 'rm -rf "$WORK"' EXIT

if [ ! -f "$TARGET/services/Cache.java" ]; then
  echo "no services/Cache.java in $TARGET"
  echo "VERDICT: FAIL nothing to grade"
  exit 2
fi

SOURCES=$(find "$TARGET" -name '*.java' -not -path '*/lab/*' -not -path '*/out/*')
if ! javac -d "$WORK" -nowarn $SOURCES lab/oracle/Invariants.java \
     lab/oracle/RandomOps.java 2> "$WORK/javac.txt"; then
  echo "it does not compile against the oracle:"
  sed 's/^/  /' "$WORK/javac.txt"
  echo "VERDICT: FAIL did not compile"
  exit 1
fi

java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp "$WORK" lab.oracle.RandomOps
