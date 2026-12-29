#!/bin/bash
# uw.sh <wyj.json> <ruch> [fps]
cd /home/user/SpinalTap/.claude/worktrees/ruch
PORO_RUCH=$2 PORO_FPS=${3:-60} PORO_OUT=$1 VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts uwagi > $1.log 2>&1; echo "KONIEC $?" >> $1.log
