cd /home/user/SpinalTap/.claude/worktrees/ruch; export VITEST_MAX_WORKERS=2
pnpm exec vitest run tools/animations/test/ustawienie.test.ts tools/animations/test/wysokosci.test.ts tools/animations/test/wiernosc.test.ts --reporter=verbose > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r9.t.log 2>&1
pnpm exec tsc --noEmit -p tools/animations > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r9.tsc.log 2>&1; echo "tsc $?" >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r9.t.log
pnpm exec eslint tools/animations packages/engine/src/renderer/clips packages/engine/test/full-motion.test.ts > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r9.lint.log 2>&1; echo "lint $?" >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r9.t.log
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r9.t.log
