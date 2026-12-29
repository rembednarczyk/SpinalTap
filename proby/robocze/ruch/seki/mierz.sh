#!/bin/bash
# mierz.sh <wyj.json> <ruchy>: pomiar „nowe" wybranych ruchów
cd /home/user/SpinalTap/.claude/worktrees/ruch
PORO_TYLKO=nowe PORO_RUCHY=$2 PORO_OUT=$1 VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts porownaj.run > $1.log 2>&1; echo "KONIEC $?" >> $1.log
