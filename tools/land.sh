#!/usr/bin/env bash
# Run inside your worktree with everything committed. Rebase -> check -> build -> the tests that matter -> fast-forward main (under a lock).
# `tools/land.sh --all` runs every test (the lead does that regularly).
set -euo pipefail
root=/home/claude/kotonoha
branch=$(git rev-parse --abbrev-ref HEAD)
[ "$branch" != "main" ] || { echo "run this from your own worktree"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "commit your changes first:"; git status --short | head; exit 1; }
exec 9>/tmp/kotonoha.land.lock
echo "waiting for the landing lock…"; flock 9
git rebase main >/tmp/rebase.$branch.log 2>&1 || { echo "REBASE CONFLICT: resolve, git rebase --continue, run land again"; tail -20 /tmp/rebase.$branch.log; exit 1; }
# The lines of the game are collected from the documents: never conflicts (.gitattributes), always fresh on main.
node tools/strings.mjs >/dev/null || { echo "STRINGS FAILED: see the lines above, in \`\`\`strings blocks of docs/"; exit 1; }
git diff --quiet -- src/game/strings.data.ts || git commit -qm "strings: as the documents say" -- src/game/strings.data.ts
files=$(git diff --name-only main HEAD)
[ -n "$files" ] || { echo "nothing to land"; exit 0; }
if [ "${1:-}" != "--all" ] && ! grep -qvE '^(docs/|.*\.md$)' <<<"$files"; then
  git -C "$root" merge --ff-only "$branch" >/dev/null || { echo "main moved, run land again"; exit 1; }
  echo "LANDED $(git rev-parse --short HEAD) on main (documents only)"; exit 0
fi
nice -n 6 node_modules/.bin/tsc --noEmit -p tsconfig.json || { echo "TYPECHECK FAILED"; exit 1; }
node tools/build.mjs --quiet || { echo "BUILD FAILED"; exit 1; }
pick=""
add(){ for t in test/$1; do [ -f "$t" ] && [[ " $pick " != *" $t "* ]] && pick="$pick $t"; done; return 0; }
if [ "${1:-}" = "--all" ] || grep -qE '^(tools/build|package|tsconfig)' <<<"$files"; then add '*.test.mjs'; fi
while read -r f; do case "$f" in
  src/audio/*) add 'audio*.test.mjs';;
  src/ink/*|assets/strokes/*) add 'ink*.test.mjs';;
  src/kit/stage/*|src/kit/arch/*) add 'kit-stage*.test.mjs';;
  src/kit/nature/*) add 'nature*.test.mjs';;
  src/kit/geo.ts) add 'core*.test.mjs'; add 'kit*.test.mjs'; add 'nature*.test.mjs'; add 'chars*.test.mjs';;
  src/chars/*) add 'chars*.test.mjs';;
  src/lang/*) add 'lang*.test.mjs'; add 'game*.test.mjs'; add 'ui*.test.mjs';;
  src/core/*) add 'core*.test.mjs'; add 'game-rules.test.mjs';;
  src/game/*) add 'game*.test.mjs'; add 'lang-text.test.mjs';;
  src/ui/*|assets/fonts/*) add 'ui*.test.mjs'; add 'lang-text.test.mjs';;
  src/scenes/*) n=$(basename "$f" .ts); add "${n%%.*}*.test.mjs"; add 'lang-text.test.mjs';;
  test/*.test.mjs) add "$(basename "$f")";;
esac; done <<<"$files"
if [ -n "$pick" ]; then nice -n 6 node --test $pick >/tmp/test.$branch.log 2>&1 || { echo "TESTS FAILED ($pick)"; grep -E "^not ok|not ok|Error|expected" /tmp/test.$branch.log | head -40; exit 1; }; fi
git -C "$root" merge --ff-only "$branch" >/dev/null || { echo "main moved, run land again"; exit 1; }
echo "LANDED $(git rev-parse --short HEAD) on main (tests:${pick:- none needed})"
