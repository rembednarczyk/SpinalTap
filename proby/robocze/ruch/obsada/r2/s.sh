#!/bin/bash
# uruchamia sondę: s.sh <plik testu>
cd /home/user/SpinalTap/.claude/worktrees/obsada
VITEST_MAX_WORKERS=1 timeout 240 pnpm exec vitest run "$1" 2>&1 | grep -E "rror|×|passed|failed"| head
