cd /home/user/SpinalTap/.claude/worktrees/lezacy2
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/takedown-clips.test.ts packages/engine/test/lying-jump.test.ts
echo "KONIEC $?"
