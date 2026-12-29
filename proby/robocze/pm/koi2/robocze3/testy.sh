cd /home/user/SpinalTap/.claude/worktrees/karp; timeout 60 pnpm exec eslint packages/engine/src/renderer/koi-carp; echo lint $?
/home/user/bin/seki-heavy timeout 880 bash -c 'pnpm exec tsc --noEmit -p packages/engine; echo tsc $?; VITEST_MAX_WORKERS=2 pnpm exec vitest run packages/engine/test/facade2077.test.ts packages/engine/test/koi-sign.test.ts packages/engine/test/koi-pond.test.ts packages/engine/test/neon-look.test.ts packages/engine/test/neon-air.test.ts'
echo koniec
