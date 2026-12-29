#!/bin/bash
# bud.sh <nazwa dist>  (z worktree zdobienia)
cd /home/user/SpinalTap/.claude/worktrees/zdobienia
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
O=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app build > $O/bud-$1.log 2>&1; rc=$?
[ $rc = 0 ] && { rm -rf $O/$1; cp -r packages/app/dist $O/$1; { git rev-parse HEAD; git status --short | grep -v '^??'; } > $O/$1.sha; }
echo "KONIEC $rc" >> $O/bud-$1.log
