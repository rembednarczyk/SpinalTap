#!/bin/bash
# dbg.sh <ruch> <od-do> <plik.json>
cd /home/user/SpinalTap/.claude/worktrees/ruch
PORO_OUT=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/$3 DBG=$2 PORO_RUCHY=$1 PORO_TYLKO=nowe VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts 2>&1 | grep -E "Error|FAIL|failed" 
