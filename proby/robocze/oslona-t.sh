#!/bin/bash
# oslona-t.sh <log> <pliki testów...>
cd /home/user/SpinalTap/.claude/worktrees/oslona-ruch; L=$1; shift
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run "$@" > /tmp/claude-0/s/999399459739/scratchpad/$L 2>&1
