#!/bin/bash
# r2.sh <log> <testy...>
cd /home/user/SpinalTap/.claude/worktrees/ruch
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
L=$1; shift
/home/user/bin/seki-heavy timeout ${T:-900} pnpm exec vitest run "$@" > $L 2>&1; echo "koniec $?" >> $L
