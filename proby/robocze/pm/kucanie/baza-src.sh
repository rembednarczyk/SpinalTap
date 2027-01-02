#!/bin/bash
# baza-src.sh <polecenie…>: packages/engine/src z punktu rozejścia z main na czas polecenia
cd /home/user/SpinalTap/.claude/worktrees/kucanie
git diff --quiet HEAD -- packages/engine/src || { echo "niezatwierdzone zmiany"; exit 1; }
trap 'git checkout -q HEAD -- packages/engine/src' EXIT
git checkout -q 5498762c2 -- packages/engine/src
"$@"
