#!/usr/bin/env bash
# Part 3 of the ladder, with every earlier part run again:  bash part3.sh [folder]
exec bash "$(dirname "$0")/grade.sh" 3 "$@"
