cd /home/user/SpinalTap/.claude/worktrees/zdobienia; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run "${@/#/packages/engine/test/}" 2>&1 | grep -v "^ *✓" | tail -${T:-90}
