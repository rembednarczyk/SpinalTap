#!/bin/bash
# vt.sh <pliki...>: krotkie wyniki
cd /home/user/SpinalTap/.claude/worktrees/tulow
VITEST_MAX_WORKERS=2 timeout ${T:-115} pnpm exec vitest run "$@" --silent 2>&1 | grep -v "^ *at \|^$\|^BJS\|^stdout\|⎯⎯⎯\| ❯ packages.*node_modules" | cut -c1-260 | head -${N:-90}
