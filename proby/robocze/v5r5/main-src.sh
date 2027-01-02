#!/bin/bash
# main-src.sh <ref> <polecenie>: packages/engine/src z <ref> na czas polecenia (własne worktree, tylko zatwierdzone)
cd /home/user/SpinalTap/.claude/worktrees/kucanie
git diff --quiet HEAD -- packages/engine/src || { echo niezatwierdzone; exit 1; }
trap 'git rm -rq --cached packages/engine/src; rm -rf packages/engine/src; git checkout -q HEAD -- packages/engine/src' EXIT
ref=$1; shift
git rm -rq --cached packages/engine/src; rm -rf packages/engine/src; git checkout -q $ref -- packages/engine/src
"$@"
