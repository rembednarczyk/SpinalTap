#!/bin/bash
# usage: nogi1-t.sh <log> <tests...>
cd /home/user/SpinalTap/.claude/worktrees/nogi
log=/tmp/claude-0/s/999399459739/scratchpad/nogi1-$1.log; shift
VITEST_MAX_WORKERS=2 timeout 500 pnpm exec vitest run "$@" > $log 2>&1
grep -E "^ +×|Error:|❯ packages.*test.ts:|Tests |Duration|error" $log | head -${N:-60}
