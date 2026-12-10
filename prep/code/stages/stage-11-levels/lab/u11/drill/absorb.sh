#!/usr/bin/env bash
# Grades the fifteen-minute rep: a level added and a level removed at run time, as
# LeveledCache.grow() and LeveledCache.shrink(). It is grade.sh with the checks of
# Absorb.java.
#
#   bash lab/u11/drill/absorb.sh                 your folder: prep/drills/u11
#   bash lab/u11/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u11/runs/absorb-reference.txt, and on this stage as it stands, with neither
# method in it, into lab/u11/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
