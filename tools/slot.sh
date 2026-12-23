#!/usr/bin/env bash
# usage: tools/slot.sh <command...>  -> runs the command in one of 2 machine-wide browser slots (waits its turn)
set -uo pipefail
N=2
while true; do
  for i in $(seq 1 $N); do
    exec 8>"/tmp/kotonoha.slot.$i"
    if flock -n 8; then nice -n 8 "$@"; rc=$?; flock -u 8; exit $rc; fi
    exec 8>&-
  done
  sleep 0.$((RANDOM % 5 + 2))
done
