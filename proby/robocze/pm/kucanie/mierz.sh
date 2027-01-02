#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/kucanie
PORO_OUT=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/$1.json PORO_FPS=${2:-60} PORO_RUCH=$3 /home/user/bin/seki-heavy timeout 230 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts kucanie 2>&1 | grep -E "Error|✗|FAIL|passed|failed" | head
