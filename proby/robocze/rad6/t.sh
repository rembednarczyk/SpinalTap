#!/bin/bash
# t.sh <wynik> <przypadki> <ziarna> [krok]
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz5; rm -f $S/rad6/$1.txt
V_EVERY=${4:-60} V_SEEDS=$3 V_CASES=$2 V_OUT=$S/rad6/$1.txt VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run packages/sim/test/rad6-trasa.test.ts 2>&1 | grep -E 'passed|failed|rror' | head -5
