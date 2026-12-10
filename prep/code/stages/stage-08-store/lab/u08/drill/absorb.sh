#!/usr/bin/env bash
# Grades the fifteen-minute rep: invalidateNamespace(name) added to stage eight's
# cache. It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u08/drill/absorb.sh                 your folder: prep/drills/u08
#   bash lab/u08/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u08/runs/absorb-reference.txt, and on this stage as it stands, with no such
# method in it, into lab/u08/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
