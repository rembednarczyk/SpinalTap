#!/bin/bash
# oslona-probe.sh <nazwa> [ENV=...]: pomiar w tle, wynik w oslona-<nazwa>.txt
cd /home/user/SpinalTap/.claude/worktrees/oslona-ruch
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1; shift
env "$@" OUT=$S/oslona-$N.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1100 pnpm exec vitest run packages/engine/test/zz-oslona-probe.test.ts > $S/oslona-$N.log 2>&1
