#!/bin/bash
# sonda.sh <nazwa> [stany] [kto] : zmienne SFPS DLONIE
cd /home/user/SpinalTap/.claude/worktrees/upadki
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
SONDA_OUT=$K/$1.json STANY=${2:-stoi,chod0,chod7,chod14,chod21,bieg,kucki} KTO=${3:-kaito,hana} VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/_sonda-upadki.test.ts --testTimeout 800000 2>&1 | grep -vE "^\s*$" | tail -25; echo SONDA $1
