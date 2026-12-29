#!/bin/bash
# r2v.sh <out.json> ONLY FPS
cd /home/user/SpinalTap/.claude/worktrees/ruch
export VITEST_MAX_WORKERS=2 V_OUT=$1 ONLY=$2 FPS=$3
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run -c tools/animations/src/porownaj/vitest.config.ts v-ruch > $1.log 2>&1; echo "koniec $?" >> $1.log
