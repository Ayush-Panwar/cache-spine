#!/usr/bin/env bash
# Grades the ten-minute rep: getAverage() on the cache of stage three. It is
# grade.sh with the checks of Absorb.java.
#
#   bash lab/u03/drill/absorb.sh                 your folder: prep/drills/u03
#   bash lab/u03/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it,
# into lab/u03/runs/absorb-reference.txt, and on this stage as it stands, with no
# getAverage in it, into lab/u03/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
