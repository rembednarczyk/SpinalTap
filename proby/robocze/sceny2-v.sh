#!/bin/bash
# użycie: sceny2-v.sh <log> <pliki...>
L=/tmp/claude-0/s/999399459739/scratchpad/$1; shift
cd /home/user/SpinalTap/.claude/worktrees/sceny2
VITEST_MAX_WORKERS=1 pnpm exec vitest run "$@" > $L 2>&1
grep -E "×|AssertionError|Error:|Tests  |Test Files" $L | head -40
grep -E "[0-9]{4,}ms" $L | head
