#!/usr/bin/env bash
# Grades the fifteen-minute rep: the value a key held at an earlier tick, as the
# method getAsOf(key, tick) on the cache. It is grade.sh with the checks of
# Absorb.java.
#
#   bash lab/u22/drill/absorb.sh                 your folder: prep/drills/u22
#   bash lab/u22/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u22/runs/absorb-reference.txt, and on this stage as it stands, with no such
# method in it, into lab/u22/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
