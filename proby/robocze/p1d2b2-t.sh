cd /home/user/SpinalTap/.claude/worktrees/mgla; export VITEST_MAX_WORKERS=2; L=/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2b/testy3.log
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run "$@" > $L 2>&1; grep -E "FAIL|Tests|AssertionError|❯ packages/engine/test" $L | sort -u | head -30
