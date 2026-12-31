#!/bin/bash
# bieg.sh <nazwa> <regex> <ziarna> <lim> [trace]
S=/tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi
cd /home/user/SpinalTap/.claude/worktrees/dostawy/packages/sim
export V_RE="$2" V_SEEDS="$3" V_LIM="$4" V_OUT="$S/$1.txt" VITEST_MAX_WORKERS=2
[ -n "$5" ] && export V_TR=1
exec /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run test/zz-dostawy-korki.test.ts > "$S/$1.log" 2>&1
