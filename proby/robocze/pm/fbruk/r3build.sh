#!/bin/bash
set -e
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; cd /home/user/SpinalTap/.claude/worktrees/bruk
git diff --quiet HEAD
timeout 400 pnpm --filter @seki/app build > $B/r3b-po.log 2>&1; rm -rf $B/dist-po; cp -r packages/app/dist $B/dist-po; git rev-parse HEAD > $B/dist-po.sha
git checkout -q 73d7325da -- packages/engine/src
timeout 400 pnpm --filter @seki/app build > $B/r3b-przed.log 2>&1 || true; rm -rf $B/dist-73d; cp -r packages/app/dist $B/dist-73d
git checkout -q HEAD -- packages/engine/src
git status --short
