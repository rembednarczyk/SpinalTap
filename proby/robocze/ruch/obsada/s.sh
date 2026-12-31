#!/bin/bash
# s.sh out: sonda spódnicy (zmienne KTO RUCHY KOL OD WIERSZE)
export VITEST_MAX_WORKERS=2; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
cd /home/user/SpinalTap/.claude/worktrees/obsada; OUT=$O/$1 $O/sam.sh timeout 220 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts zz-spod > $O/s.log 2>&1 || tail -30 $O/s.log
