#!/usr/bin/env bash
# Run inside your worktree with everything committed. Rebase -> check -> build -> the tests that matter -> fast-forward main (under a lock).
# `tools/land.sh --all` runs every test (the lead does that regularly).
# Before it waits for the lock it plays every place you changed that has a play file (tools/dry.mjs, no browser, about 20 s), so that main stays playable.
# `tools/land.sh --wip` lands a place that cannot be played to its end yet; the release lead gets a line about it.
set -euo pipefail
root=/home/claude/kotonoha
branch=$(git rev-parse --abbrev-ref HEAD)
[ "$branch" != "main" ] || { echo "run this from your own worktree"; exit 1; }
[ "$branch" != "HEAD" ] || { echo "NOT LANDED: you stand on no branch. git checkout -B <name>, then land again"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "commit your changes first:"; git status --short | head; exit 1; }
# All of them on one ticket of the queue, not one ticket each; and what has been played to its end with exactly this source is not played again when you land a second time.
# `tools/land.sh --play` only plays them (while you go on elsewhere); the landing afterwards finds them done.
played=/tmp/kotonoha.played; mkdir -p "$played"
mark(){ echo "$played/$1.$(git rev-parse HEAD:src "HEAD:test/play/$1.txt" HEAD:tools/dry.mjs | sha1sum | cut -c1-16)"; }
places=""
for id in $(git diff --name-only "$(git merge-base main HEAD)" HEAD -- src/scenes test/play | sed -E 's#^(src/scenes|test/play)/##; s#[.-].*$##' | sort -u); do
  [ -f "test/play/$id.txt" ] && [ -f "src/scenes/$id.ts" ] && [ -f tools/dry.mjs ] || continue
  [ -f "$(mark "$id")" ] || places="$places $id"
done
if [ -n "$places" ] && [ -z "${KOTONOHA_DRY:-}" ]; then
  KOTONOHA_QUEUE=/tmp/kotonoha.dry.queue KOTONOHA_SLOTS=/tmp/kotonoha.dry.slot tools/slot.sh env KOTONOHA_DRY=1 bash tools/land.sh --play "${1:-}" || exit 1
elif [ -n "$places" ]; then
  for id in $places; do
    if nice -n 6 timeout 1500 node tools/dry.mjs "$id" >"/tmp/play.$branch.log" 2>&1; then touch "$(mark "$id")"; continue; fi
    why=$(grep -m1 STUCK "/tmp/play.$branch.log" || tail -1 "/tmp/play.$branch.log")
    [[ " $* " == *" --wip "* ]] || { echo "PLAY FAILED, not landed: $id: $why"; echo "(node tools/dry.mjs $id --verbose shows every step. Not finished yet and you want it on main anyway? tools/land.sh --wip)"; exit 1; }
    echo "$(date +%H:%M) land.sh: $branch landed $id with --wip: ${why:0:300}" >>/home/claude/mail/release.md
  done
fi
[ "${1:-}" != "--play" ] || { [ -n "${KOTONOHA_DRY:-}" ] && [ "${2+x}" ] || echo "played:${places:- nothing left to play}"; exit 0; }
# Everything slow happens BEFORE the lock, against main as it is now. Under the lock only what main has gained since then is looked at again, so that nobody waits long for anybody.
again(){ # rebase and make the line file fresh
  git rebase main >/tmp/rebase.$branch.log 2>&1 || { echo "REBASE CONFLICT: resolve, git rebase --continue, run land again"; tail -20 /tmp/rebase.$branch.log; exit 1; }
  # The lines of the game are collected from the documents: never conflicts (.gitattributes), always fresh on main.
  node tools/strings.mjs >/dev/null || { echo "STRINGS FAILED: see the lines above, in \`\`\`strings blocks of docs/"; exit 1; }
  git diff --quiet -- src/game/strings.data.ts || git commit -qm "strings: as the documents say" -- src/game/strings.data.ts
  files=$(git diff --name-only main HEAD)
  [ -n "$files" ] || { echo "nothing to land"; exit 0; }
}
types(){ node tools/dead.mjs $(git diff --name-only --diff-filter=d main HEAD -- src) || exit 1; node_modules/.bin/tsc --noEmit -p tsconfig.json || { echo "TYPECHECK FAILED"; exit 1; }; }
tests(){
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
  [ -z "$pick" ] || node --test $pick >/tmp/test.$branch.log 2>&1 || { echo "TESTS FAILED ($pick)"; grep -E "^not ok|not ok|Error|expected" /tmp/test.$branch.log | head -40; exit 1; }
}
docs(){ [ "${1:-}" != "--all" ] && ! grep -qvE '^(docs/|.*\.md$)' <<<"$files"; }
pick=""; again
if ! docs "${1:-}"; then types; node tools/build.mjs --quiet || { echo "BUILD FAILED"; exit 1; }; tests "${1:-}"; fi
seen=$(git merge-base main HEAD)
exec 9>/tmp/kotonoha.land.lock
echo "waiting for the landing lock…"; flock 9
renice -n -8 -p $$ >/dev/null 2>&1 || true # everybody waits for whoever has the lock: he gets the machine
if [ "$(git rev-parse main)" != "$seen" ]; then
  gained=$(git diff --name-only "$seen" main); again
  if ! docs "${1:-}" && grep -qvE '^(docs/|.*\.md$)' <<<"$gained"; then
    types; node tools/build.mjs --quiet || { echo "BUILD FAILED"; exit 1; }
    # both sides have changed the same file, or the shared rules: the quick tests once more
    if [ -n "$(comm -12 <(sort -u <<<"$files") <(sort -u <<<"$gained"))" ]; then node --test test/game-rules.test.mjs test/core-misc.test.mjs test/lang-text.test.mjs >/tmp/test.$branch.log 2>&1 || { echo "TESTS FAILED after somebody else's landing"; grep -E "^not ok" /tmp/test.$branch.log | head; exit 1; }; fi
  fi
fi
git -C "$root" merge --ff-only "$branch" >/dev/null || { echo "main moved, run land again"; exit 1; }
if docs "${1:-}"; then echo "LANDED $(git rev-parse --short HEAD) on main (documents only)"; else echo "LANDED $(git rev-parse --short HEAD) on main (tests:${pick:- none needed})"; fi
