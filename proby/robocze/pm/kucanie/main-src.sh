#!/bin/bash
# main-src.sh <polecenie…>: cały packages/engine/src z origin/main na czas polecenia
cd /home/user/SpinalTap/.claude/worktrees/kucanie
git diff --quiet HEAD -- packages/engine/src || { echo "niezatwierdzone zmiany"; exit 1; }
trap 'git checkout -q HEAD -- packages/engine/src' EXIT
git checkout -q origin/main -- packages/engine/src
"$@"
