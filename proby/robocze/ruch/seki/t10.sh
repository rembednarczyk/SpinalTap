cd /home/user/SpinalTap/.claude/worktrees/ruch; export VITEST_MAX_WORKERS=2
(cd tools/animations && pnpm run typecheck) > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.tsc.log 2>&1; echo "tsc $?" > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.t.log
USTAWIENIE=1 pnpm exec vitest run tools/animations/test/ustawienie.test.ts --update=all > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.u.log 2>&1
pnpm exec vitest run tools/animations/test/ustawienie.test.ts tools/animations/test/wysokosci.test.ts tools/animations/test/wiernosc.test.ts packages/engine/test/full-motion.test.ts packages/app/test/boot-params.test.ts packages/app/test/game-renderer.test.ts --reporter=verbose >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.t.log 2>&1
pnpm exec eslint tools/animations > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.lint.log 2>&1; echo "lint $?" >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.t.log
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r10.t.log
