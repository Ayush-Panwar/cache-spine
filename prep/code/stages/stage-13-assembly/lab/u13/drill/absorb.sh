#!/usr/bin/env bash
# Grades the fifteen-minute rep: a capacity per tenant through the manager, as the
# class services/TenantCaches. It is grade.sh with the checks of Absorb.java.
#
#   bash lab/u13/drill/absorb.sh                 your folder: prep/drills/u13
#   bash lab/u13/drill/absorb.sh some/folder     any other folder
#
# run-all.sh runs it twice: on this stage with the reference answer laid over it, into
# lab/u13/runs/absorb-reference.txt, and on this stage as it stands, with no such
# class in it, into lab/u13/runs/absorb-before.txt.
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/grade.sh" absorb "$@"
exit 0
