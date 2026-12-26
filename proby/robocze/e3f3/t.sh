cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; VITEST_MAX_WORKERS=2 pnpm exec vitest run packages/engine/test/sheet- "$@" 2>&1 | grep "✓\|×\|Assert\|Tests\|Error\|passed" | head -50
