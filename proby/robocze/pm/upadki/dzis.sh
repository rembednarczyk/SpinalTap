#!/bin/bash
# dzis.sh <polecenie…>: silnik z origin/main na czas polecenia, potem z powrotem
cd /home/user/SpinalTap/.claude/worktrees/upadki
B=aeae2fa2e
F=$(git diff --name-only $B HEAD -- packages/engine/src | while read f; do git cat-file -e $B:$f 2>/dev/null && echo $f; done)
git diff --quiet HEAD -- packages || { echo "niezatwierdzone zmiany"; exit 1; }
trap 'git checkout -q HEAD -- $F' EXIT
git checkout -q $B -- $F
"$@"
