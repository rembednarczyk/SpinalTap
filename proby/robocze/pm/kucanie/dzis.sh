#!/bin/bash
# dzis.sh <polecenie…>: silnik z origin/main na czas polecenia, potem z powrotem
cd /home/user/SpinalTap/.claude/worktrees/kucanie
F="packages/engine/src/renderer/clips/body-pose.ts packages/engine/src/renderer/clips/crouch-clips.ts packages/engine/src/renderer/clips/leg-pose.ts"
git diff --quiet HEAD -- $F || { echo "niezatwierdzone zmiany"; exit 1; }
trap 'git checkout -q HEAD -- $F' EXIT
git checkout -q dda07a3b6 -- $F
"$@"
