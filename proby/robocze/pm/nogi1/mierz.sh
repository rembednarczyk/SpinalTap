#!/usr/bin/env bash
# mierz.sh <katalog wyniku> [sytuacje]
cd /home/user/SpinalTap/.claude/worktrees/nogi
mkdir -p "$1"
NOGI_OUT="$1" NOGI_SYT="${2:-stop,cios,oslona,oslona-ranny,sprint,sprint-stop}" VITEST_MAX_WORKERS=2 timeout 900 pnpm exec vitest run packages/app/test/nogi1-pomiar.test.ts > "$1/log.txt" 2>&1
tail -8 "$1/log.txt" | cut -c1-200
