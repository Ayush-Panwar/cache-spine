#!/usr/bin/env bash
# Grades the ten-minute rep: pin(key) and unpin(key) added to stage ten, a second
# protection beside the parent guard. It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u10/drill/absorb.sh                 your folder: prep/drills/u10
#   bash lab/u10/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u10/runs/absorb-reference.txt, and on this stage as it stands, with no pin in
# it, into lab/u10/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
