#!/usr/bin/env bash
# A fresh sheet for the written rep of unit fourteen.
#
#   bash prep/drills/u14/start.sh          makes prep/drills/u14/my/defence.txt
#
# An earlier sheet is kept beside it with the time in its name, never overwritten.
set -u
cd "$(dirname "$0")" || exit 0
mkdir -p my
if [ -f my/defence.txt ]; then
  mv my/defence.txt "my/defence-$(date +%Y%m%d-%H%M%S).txt"
fi
cp template.txt my/defence.txt
echo "your sheet: prep/drills/u14/my/defence.txt"
echo "when the clock ends: bash prep/drills/u14/grade.sh"
