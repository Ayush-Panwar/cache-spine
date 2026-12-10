#!/usr/bin/env bash
# Grades the ten-minute rep: most recently used, added to stage two and reachable as
# Policies.byName("MRU"). It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u02/drill/absorb.sh                 your folder: prep/drills/u02
#   bash lab/u02/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u02/runs/absorb-reference.txt, and on this stage as it stands, with no such rule
# in it, into lab/u02/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
