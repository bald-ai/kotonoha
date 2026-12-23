#!/usr/bin/env bash
# usage: tools/tree.sh <name>  -> creates /home/claude/wt/<name> on branch <name>
set -euo pipefail
name="$1"; root=/home/claude/kotonoha; wt=/home/claude/wt/$name
mkdir -p /home/claude/wt
if [ -d "$wt" ]; then echo "exists: $wt"; exit 0; fi
( flock 9
  if git -C "$root" show-ref -q --verify "refs/heads/$name"; then git -C "$root" worktree add -q "$wt" "$name"
  else git -C "$root" worktree add -q -b "$name" "$wt" main; fi
) 9>/tmp/kotonoha.git.lock
ln -sfn "$root/node_modules" "$wt/node_modules"
echo "$wt"
