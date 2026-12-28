cd /home/user/SpinalTap/.claude/worktrees/pauza
VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run "$@" 2>&1 | grep -vE "^ FAIL" | tail -${N:-30}
