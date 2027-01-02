#!/bin/bash
# <log> <pliki...>
cd /home/user/SpinalTap/.claude/worktrees/kucanie; L=$1; shift
export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run "$@" > $L 2>&1; echo "rc $?" >> $L
