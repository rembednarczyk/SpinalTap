#!/bin/bash
# run.sh <k|l> <out> [who]
S=/tmp/claude-0/s/999399459739/scratchpad/v5r5
cd /home/user/SpinalTap/.claude/worktrees/kucanie
V_WHO=${3:-seki} V_OUT=$S/$2.txt VITEST_MAX_WORKERS=1 timeout 800 pnpm exec vitest run packages/engine/test/zz-v5$1.test.ts > $S/$2.log 2>&1
