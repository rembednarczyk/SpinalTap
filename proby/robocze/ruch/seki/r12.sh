cd /home/user/SpinalTap/.claude/worktrees/ruch; export VITEST_MAX_WORKERS=2
WIERNOSC=1 USTAWIENIE=1 pnpm exec vitest run tools/animations/test/ustawienie.test.ts tools/animations/test/wiernosc.test.ts --update=all > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r12.u.log 2>&1
pnpm exec vitest run tools/animations/test/ustawienie.test.ts tools/animations/test/wysokosci.test.ts tools/animations/test/wiernosc.test.ts > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r12.log 2>&1; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/r12.log
