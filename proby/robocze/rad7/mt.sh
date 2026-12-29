#!/bin/bash
# mt.sh <plik testu> <-t> : bieg testu, skrót
cd /home/user/SpinalTap/.claude/worktrees/radiowoz5; VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run $1 ${2:+-t "$2"} 2>&1 | grep -E "passed|failed|expected|^[-+] |rror| ×"
