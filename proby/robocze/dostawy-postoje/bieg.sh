#!/bin/bash
# bieg.sh <nazwa> <tryb> <ziarna> [regex] [at] [hold]
O=/tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje
cd ${W:-/home/user/SpinalTap/.claude/worktrees/dostawy}
export P_MODE=$2 P_SEEDS=$3 P_RE="${4:-.}" P_OUT=$O/$1.jsonl VITEST_MAX_WORKERS=2
[ -n "$5" ] && export P_AT=$5; [ -n "$6" ] && export P_HOLD=$6
exec /home/user/bin/seki-heavy timeout 1100 pnpm exec vitest run packages/sim/test/zz-postoje- > $O/$1.log 2>&1
