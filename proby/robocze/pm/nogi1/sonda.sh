#!/usr/bin/env bash
# sonda.sh <plik wyniku> [-t wzorzec]
cd /home/user/SpinalTap/.claude/worktrees/nogi; o="$1"; shift
SONDA_OUT="$o" VITEST_MAX_WORKERS=2 timeout 600 pnpm exec vitest run packages/engine/test/nogi1-sonda.test.ts "$@" > "$o.log" 2>&1; tail -6 "$o.log" | cut -c1-160; cat "$o"
