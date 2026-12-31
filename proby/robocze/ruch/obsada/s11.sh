#!/bin/bash
# te same testy na wersji sprzed rundy (db032e9ba): własny worktree w scratchpadzie
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; W=/home/user/SpinalTap/.claude/worktrees/obsada; export VITEST_MAX_WORKERS=2
cd $W; P=packages/engine/src/renderer
while ! grep -q GOTOWE $S/s8.log; do sleep 5; done
echo start
