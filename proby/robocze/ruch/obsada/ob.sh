#!/bin/bash
# KTO=... RUCHY=... ob.sh <nazwa>  (albo KOSZT=8 ob.sh koszt)
cd /home/user/SpinalTap/.claude/worktrees/obsada
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
export OUT=$O/$1.json VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts zz-obs > $O/$1.log 2>&1
echo "koniec $?" >> $O/$1.log
