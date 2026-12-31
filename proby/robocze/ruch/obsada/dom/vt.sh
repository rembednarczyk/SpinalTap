#!/bin/bash
# vt.sh <log> <pliki testów...>
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; L=$1; shift
cd /home/user/SpinalTap/.claude/worktrees/obsada; export VITEST_MAX_WORKERS=2
$O/sam.sh timeout 900 pnpm exec vitest run "$@" > $L 2>&1; echo "KOD $?" >> $L
