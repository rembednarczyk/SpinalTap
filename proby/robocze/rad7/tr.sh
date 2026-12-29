#!/bin/bash
# tr.sh <wynik> <ziarno> <ruch> <od> <do> <kroki>
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz5; rm -f $S/rad7/$1.txt
V_CROWD=low V_TRAFFIC=$3 V_SEEDS=$2 V_CASES="${7:-[[82,20,-15,8]]}" V_STEPS=$6 V_FROM=$4 V_TO=$5 V_TR=$S/rad7/$1.txt V_OUT=$S/rad7/$1.out VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run packages/sim/test/rad7-dyn.test.ts 2>&1 | grep -E "passed|failed|rror"
