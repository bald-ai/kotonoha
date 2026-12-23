#!/usr/bin/env bash
# Run inside your worktree with everything committed. Rebase -> check -> build -> test -> fast-forward main (under a lock).
set -euo pipefail
root=/home/claude/kotonoha
branch=$(git rev-parse --abbrev-ref HEAD)
[ "$branch" != "main" ] || { echo "run this from your own worktree"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "commit your changes first:"; git status --short | head; exit 1; }
exec 9>/tmp/kotonoha.land.lock
echo "waiting for the landing lock…"; flock 9
git rebase main >/tmp/rebase.$branch.log 2>&1 || { echo "REBASE CONFLICT: resolve, git rebase --continue, run land again"; tail -20 /tmp/rebase.$branch.log; exit 1; }
if [ -f tsconfig.json ]; then npx tsc --noEmit -p tsconfig.json || { echo "TYPECHECK FAILED"; exit 1; }; fi
if [ -f tools/build.mjs ]; then node tools/build.mjs --quiet || { echo "BUILD FAILED"; exit 1; }; fi
if ls test/*.test.mjs >/dev/null 2>&1; then node --test test/*.test.mjs >/tmp/test.$branch.log 2>&1 || { echo "TESTS FAILED"; grep -E "^not ok|not ok|Error|expected" /tmp/test.$branch.log | head -40; exit 1; }; fi
git -C "$root" merge --ff-only "$branch" >/dev/null || { echo "main moved, run land again"; exit 1; }
echo "LANDED $(git rev-parse --short HEAD) on main"
