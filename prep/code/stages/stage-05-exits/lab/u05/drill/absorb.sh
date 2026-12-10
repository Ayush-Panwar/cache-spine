#!/usr/bin/env bash
# Grades the ten-minute rep: strategies/GhostKeys.java, a listener that remembers the
# keys that were evicted. It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u05/drill/absorb.sh                 your folder: prep/drills/u05
#   bash lab/u05/drill/absorb.sh some/folder     any other folder
# run-all.sh runs it twice: on this stage with the reference answer laid over it,
# into lab/u05/runs/absorb-reference.txt, and on this stage as it stands into
# lab/u05/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
