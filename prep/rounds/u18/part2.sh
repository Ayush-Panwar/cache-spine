#!/usr/bin/env bash
# Part 2 of the ladder, with every earlier part run again:  bash part2.sh [folder]
exec bash "$(dirname "$0")/grade.sh" 2 "$@"
