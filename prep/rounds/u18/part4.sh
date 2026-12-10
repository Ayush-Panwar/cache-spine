#!/usr/bin/env bash
# Part 4 of the ladder, with every earlier part run again:  bash part4.sh [folder]
exec bash "$(dirname "$0")/grade.sh" 4 "$@"
