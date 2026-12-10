#!/usr/bin/env bash
# Grades the ten-minute rep: getRandom() on the cache of stage four, a key held at
# that moment, in constant time, safe from many threads. It is grade.sh with the
# checks of Absorb.java.
#
#   bash lab/u04/drill/absorb.sh                 your folder: prep/drills/u04
#   bash lab/u04/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u04/runs/absorb-reference.txt, and on this stage as it stands, with no such
# method in it, into lab/u04/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
