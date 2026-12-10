#!/usr/bin/env bash
# Grades the twenty-minute rep: "expired first, then the lowest priority, then least
# recently used" as one more rule, strategies/PriorityPolicy, on stage twelve. It is
# grade.sh with the checks of Absorb.java.
#
#   bash lab/u12/drill/absorb.sh                 your folder: prep/drills/u12
#   bash lab/u12/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u12/runs/absorb-reference.txt, and on this stage as it stands, with no such rule
# in it, into lab/u12/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
