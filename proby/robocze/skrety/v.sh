#!/bin/bash
# v.sh <testy...>: vitest z katalogu głównego przez kolejkę
cd /home/user/SpinalTap/.claude/worktrees/skrety
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 3400 pnpm exec vitest run "$@"
