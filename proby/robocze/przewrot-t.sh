#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/przewrot
VITEST_MAX_WORKERS=2 timeout 235 pnpm exec vitest run "$@" 2>&1 | grep -vE '^\s*$' | tail -${N:-40} | cut -c1-210
