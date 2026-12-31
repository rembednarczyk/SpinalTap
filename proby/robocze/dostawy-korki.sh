#!/bin/bash
# $1 nazwa wyniku, $2 regex, $3 ziarna
cd /home/user/SpinalTap/.claude/worktrees/dostawy/packages/sim
export VITEST_MAX_WORKERS=2 V_RE="${2:-^(Krakowskie|Jezuicka|Archidiako)}" V_SEEDS="${3:-1,2,3,4,5,6}" V_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi/$1.txt
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run test/zz-dostawy-korki.test.ts > /tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi/$1.log 2>&1
echo "KONIEC $?" >> /tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi/$1.log
