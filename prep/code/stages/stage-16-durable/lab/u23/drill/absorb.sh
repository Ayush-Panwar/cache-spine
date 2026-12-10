#!/usr/bin/env bash
# Grades the fifteen-minute rep: SAVE that does not make writers wait while the
# snapshot is written. It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u23/drill/absorb.sh                 your folder: prep/drills/u23
#   bash lab/u23/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u23/runs/absorb-reference.txt, and on this stage as it stands, whose SAVE holds
# the lock for the whole snapshot, into lab/u23/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
