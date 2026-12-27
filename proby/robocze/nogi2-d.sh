#!/bin/bash
# nogi2-d.sh <file> : runs a probe that appends to $VP_OUT and shows it
cd /home/user/SpinalTap/.claude/worktrees/nogi; export VP_OUT=/tmp/claude-0/s/999399459739/scratchpad/nogi2-d.txt; rm -f $VP_OUT
for i in 1; do :; done
VITEST_MAX_WORKERS=2 timeout 500 pnpm exec vitest run "$@" 2>&1 | grep -E "^ +×|Error:|Tests |Duration" | cut -c1-260 | head -${N:-40}; [ -f $VP_OUT ] && cat $VP_OUT
