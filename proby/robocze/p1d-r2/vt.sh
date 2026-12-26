#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/farba; VITEST_MAX_WORKERS=2 timeout 900 pnpm exec vitest run "$@" 2>&1 | tail -${N:-60}
