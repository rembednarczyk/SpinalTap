#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/koi; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run "$@" 2>&1 | grep -v "^$" | tail -${N:-80}
