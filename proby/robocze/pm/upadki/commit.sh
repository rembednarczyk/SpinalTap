#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/upadki
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
git add packages/engine/src packages/engine/test/{death*,lying-skin}.test.ts tools/animations tools/map-przelicz docs changelog.d
(echo "$1"; cat $K/stopka.txt) | git commit -q -F - && git log --oneline -1
