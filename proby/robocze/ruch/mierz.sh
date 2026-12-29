#!/bin/bash
# mierz.sh <plik.json> [ruchy] [nowe]
cd /home/user/SpinalTap/.claude/worktrees/ruch
S=/tmp/claude-0/s/999399459739/scratchpad/ruch
PORO_OUT=$S/$1 PORO_RUCHY=$2 PORO_TYLKO=$3 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts 2>&1 | grep -E "Error|error|✗|FAIL|passed|failed|❯" | head -20
