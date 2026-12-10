#!/usr/bin/env bash
# Grades the ten-minute rep: the order for a SET of changed keys, added to stage nine
# as DependencyGraph.order(Collection<K> keys). It is grade.sh with the checks of
# Absorb.java.
#
#   bash lab/u09/drill/absorb.sh                 your folder: prep/drills/u09
#   bash lab/u09/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u09/runs/absorb-reference.txt, and on this stage as it stands, with no such
# method in it, into lab/u09/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
