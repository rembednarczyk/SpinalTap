#!/bin/bash
# seria.sh <worktree> <nazwa serii>
V=/tmp/claude-0/s/999399459739/scratchpad/v-luk2; cd $1; rm -f packages/sim/test/zz-vl-*; F=$(python3 -I $V/gen.py $1 $V/$2.json)
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $F > $V/$2.log 2>&1; echo $? > $V/$2.kod; rm -f $F
