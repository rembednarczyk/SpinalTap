#!/bin/bash
# kraweznik-bieg.sh <etykieta> <zestaw> <ziarna> [V_SECS V_STEPS]
S=/tmp/claude-0/s/999399459739/scratchpad; cd ${KW:-/home/user/SpinalTap/.claude/worktrees/kraweznik}
export VITEST_MAX_WORKERS=2 V_SET=$2 V_SEEDS=$3 V_SECS=${4:-90} V_STEPS=${5:-3000} V_OUT=$S/kraweznik-$1-$2.txt
rm -f $V_OUT
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/kraweznik-sonda.test.ts > $S/kraweznik-$1-$2.log 2>&1
