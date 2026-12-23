#!/usr/bin/env bash
# usage: tools/slot.sh <command...>  -> runs the command in one of 2 machine-wide browser slots.
# First come, first served. Whoever is named in /home/claude/first.txt (one worktree name per line: the people the next release waits for)
# is treated as if they had come 8 minutes earlier and may use a third slot. The release lead keeps that list short.
set -uo pipefail
N=${KOTONOHA_N:-2}; easy=0; Q=${KOTONOHA_QUEUE:-/tmp/kotonoha.queue}; L=${KOTONOHA_SLOTS:-/tmp/kotonoha.slot}; mkdir -p "$Q"
me=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." 2>/dev/null && pwd); me=${me##*/}; me=${KOTONOHA_ME:-${me:-somebody}}
at=$(date +%s%3N); grep -qxF "$me" "${KOTONOHA_FIRST:-/home/claude/first.txt}" 2>/dev/null && { at=$((at - 480000)); N=3; easy=-5; }
# Memory is the limit of this machine: 6 GB for all of us together, and the kernel kills browser pages first. Whoever has a slot waits until there is
# room (a browser needs about 1.3 GB, the other tools half a gigabyte), one start at a time.
stat=/sys/fs/cgroup/memory$(sed -n 's/^[0-9]*:memory://p' /proc/self/cgroup 2>/dev/null)/memory.stat; need=${KOTONOHA_NEED:-$([ "$Q" = /tmp/kotonoha.queue ] && echo 1300 || echo 500)}
room(){
  [ -r "$stat" ] || return 0
  local used last; used=$(awk '/^total_(rss|shmem) /{s+=$2} END{print int(s/1048576)}' "$stat"); [ $((6100 - used)) -ge "$need" ] || return 1
  last=$(stat -c %Y /tmp/kotonoha.room 2>/dev/null || echo 0); [ $(($(date +%s) - last)) -ge 10 ] || return 1
  touch /tmp/kotonoha.room
}
ticket="$Q/$at.$$.$me"; : >"$ticket"; trap 'rm -f "$ticket"' EXIT
while true; do
  first=""
  for t in "$Q"/*; do
    pid=${t##*/}; pid=${pid#*.}; pid=${pid%%.*}
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then first=$t; break; fi
    rm -f "$t" # its owner is gone
  done
  from=9; [ "$first" = "$ticket" ] || [ ! -e "$ticket" ] && from=1; [ $from = 9 ] && [ $N = 3 ] && from=3 # the fast lane never waits for the others
  if [ $from -le $N ]; then
    for i in $(seq $from $N); do
      exec 8>"$L.$i"
      if flock -n 8; then rm -f "$ticket"; for _ in $(seq 900); do room && break; sleep 1; done; nice -n $easy "$@"; rc=$?; flock -u 8; exit $rc; fi
      exec 8>&-
    done
  fi
  sleep 0.$((RANDOM % 3 + 2))
done
