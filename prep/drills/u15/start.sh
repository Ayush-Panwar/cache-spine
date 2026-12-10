#!/usr/bin/env bash
# Gives you a fresh copy of the final solution to do one card on.
#
#   bash prep/drills/u15/start.sh c11-scan      makes prep/drills/u15/yours/c11-scan
#
# It copies Main.java, models/, services/, strategies/ and repository/ from
# design/final/. A folder that is already there is left alone: delete it to start again.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
card="${1:-}"
if [ -z "$card" ] || [ ! -d "$here/$card/drill" ]; then
  echo "usage: bash prep/drills/u15/start.sh <card>"
  echo "cards: c11-scan c12-count c13-asof c35-nth c36-querykey c37-subkeys c30-storage"
  exit 0
fi
to="$here/yours/$card"
if [ -d "$to" ]; then
  echo "$to is already there; delete it to start again"
  exit 0
fi
from="$here/../../../design/final"
mkdir -p "$to"
cp "$from/Main.java" "$to/"
for d in models services strategies repository; do cp -r "$from/$d" "$to/$d"; done
echo "your copy: $to"
echo "grade it:  bash prep/drills/u15/grade.sh $card"
