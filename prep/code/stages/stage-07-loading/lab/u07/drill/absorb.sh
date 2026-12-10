#!/usr/bin/env bash
# Grades the fifteen-minute rep: Cache.getAsync(key), a future from the same load a
# get would join. It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u07/drill/absorb.sh                 your folder: prep/drills/u07
#   bash lab/u07/drill/absorb.sh some/folder     any other folder
# run-all.sh runs it twice: on this stage with the reference answer laid over it,
# into lab/u07/runs/absorb-reference.txt, and on this stage as it stands into
# lab/u07/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
