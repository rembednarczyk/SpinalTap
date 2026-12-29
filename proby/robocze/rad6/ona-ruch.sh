#!/bin/bash
# ona.sh <wynik>
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz5; rm -f $S/rad6/$1.txt
V_OUT=$S/rad6/$1.txt VITEST_MAX_WORKERS=2 timeout 900 pnpm exec vitest run packages/sim/test/rad6-ona.test.ts 2>&1 | grep -E 'passed|failed|rror' | head -5
