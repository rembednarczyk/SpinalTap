cd /home/user/SpinalTap/.claude/worktrees/obsada; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 600 bash -c "pnpm exec vitest run packages/engine/test/dead-hands.test.ts -t mori > $O/mori3.log 2>&1; pnpm exec vitest run packages/engine/test/idle-hands-model.test.ts -t mori > $O/mori4.log 2>&1"; echo GOTOWE
