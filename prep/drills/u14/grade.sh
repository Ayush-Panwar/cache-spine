#!/usr/bin/env bash
# Grade the written rep of unit fourteen.
#
#   bash prep/drills/u14/grade.sh              your sheet, prep/drills/u14/my/defence.txt
#   bash prep/drills/u14/grade.sh reference    the model sheet (after your own attempt)
#
# It prints every block, passed or wrong, and one verdict line.
set -u
cd "$(dirname "$0")" || exit 0
case "${1:-}" in
  "")        node grade.js my/defence.txt ;;
  reference) node grade.js reference/defence.txt ;;
  *)         node grade.js "$1" ;;
esac
exit 0
