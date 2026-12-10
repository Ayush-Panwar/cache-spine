#!/usr/bin/env bash
# Grades the fifteen-minute rep: countOf(value) and keysOf(value) added to the cache
# of stage fourteen, true at COMMIT and showing nothing before it. It is grade.sh
# with the checks of Absorb.java.
#
#   bash lab/u21/drill/absorb.sh                 your folder: prep/drills/u21
#   bash lab/u21/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u21/runs/absorb-reference.txt, and on this stage as it stands, with no index in
# it, into lab/u21/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
