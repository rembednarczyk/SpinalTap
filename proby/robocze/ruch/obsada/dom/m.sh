#!/bin/bash
# m.sh <wyjscie> <plik testu>
cd /home/user/SpinalTap/.claude/worktrees/obsada; rm -f $1; PINS=$1 VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run ${@:2} 2>&1 | grep -E "×|Assertion|Tests |rror" | cut -c1-240
