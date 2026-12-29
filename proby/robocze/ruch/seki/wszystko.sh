bash /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/testy.sh
cd /home/user/SpinalTap/.claude/worktrees/ruch
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run tools/animations/test packages/engine/test/full-motion.test.ts > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/testy3.log 2>&1
echo TESTY3 $?
bash /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koniec.sh > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koniec.log 2>&1
echo CALOSC
