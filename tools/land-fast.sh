#!/usr/bin/env bash
# Same result as tools/land.sh, without the queue: type-check, build and tests run BEFORE the landing lock is taken, and only the test files
# that your changes can affect. Under the lock it only merges; if main moved meanwhile, it rebases, type-checks again and runs the tests that
# the newcomers' changes can affect. Usage: tools/land-fast.sh   (inside your worktree, everything committed)
set -euo pipefail
root=/home/claude/kotonoha
branch=$(git rev-parse --abbrev-ref HEAD)
[ "$branch" != "main" ] || { echo "run this from your own worktree"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "commit your changes first:"; git status --short | head; exit 1; }

# changed files (stdin) -> test files that could notice
affected() {
  while read -r f; do case "$f" in
    test/*.test.mjs) echo "$f" ;;
    test/_load.mjs|package.json|tsconfig.json|src/env.d.ts) ls test/*.test.mjs ;;
    src/core/*|src/kit/geo.ts) ls test/core*.test.mjs test/chars*.test.mjs test/nature*.test.mjs test/ink*.test.mjs test/game*.test.mjs 2>/dev/null ;;
    src/audio/*) ls test/audio*.test.mjs ;;
    src/lang/*) ls test/lang*.test.mjs test/game*.test.mjs test/ink-strokes*.test.mjs 2>/dev/null ;;
    src/game/*) ls test/game*.test.mjs ;;
    src/ink/*|assets/strokes/*) ls test/ink*.test.mjs ;;
    src/chars/*) ls test/chars*.test.mjs ;;
    src/*) d=${f#src/}; d=${d%%/*}; ls test/"$d"*.test.mjs 2>/dev/null || true; k=$(basename "$(dirname "$f")"); ls test/"$k"*.test.mjs 2>/dev/null || true ;;
  esac; done | sort -u | while read -r t; do if [ -f "$t" ]; then echo "$t"; fi; done
}
rebase() { git rebase main >/tmp/rebase.$branch.log 2>&1 || { echo "REBASE CONFLICT: resolve, git rebase --continue, run this again"; tail -20 /tmp/rebase.$branch.log; exit 1; }; }
types() { npx tsc --noEmit -p tsconfig.json || { echo "TYPECHECK FAILED"; exit 1; }; }
tests() { # test files as arguments
  [ $# -gt 0 ] || { echo "no tests affected"; return 0; }
  echo "tests: $*"
  node --test "$@" >/tmp/test.$branch.log 2>&1 || { echo "TESTS FAILED"; grep -E "^not ok|not ok|Error|expected" /tmp/test.$branch.log | head -40; exit 1; }
}
merge() { git -C "$root" merge --ff-only "$branch" >/dev/null || { echo "main moved, run this again"; exit 1; }; echo "LANDED $(git rev-parse --short HEAD) on main"; }

base=$(git rev-parse main); rebase; types
node tools/build.mjs --quiet --out "dist/land.html" || { echo "BUILD FAILED"; exit 1; }
tests $(git diff --name-only main HEAD | affected)
exec 9>/tmp/kotonoha.land.lock; echo "checks passed, waiting for the landing lock…"; flock 9
if [ "$(git rev-parse main)" != "$base" ]; then
  new=$(git diff --name-only "$base" main); rebase; types
  # Only what both sides can influence needs another look.
  mine=$(git diff --name-only main HEAD | affected); theirs=$(echo "$new" | affected)
  tests $(comm -12 <(echo "$mine") <(echo "$theirs"))
fi
merge
