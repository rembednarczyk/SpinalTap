cd /home/user/SpinalTap/.claude/worktrees/ruch; P="pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts"
PORO_OUT=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koszt.json VITEST_MAX_WORKERS=1 $P koszt.run > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koszt.log 2>&1
PORO_OUT=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/przejscia-koniec.json VITEST_MAX_WORKERS=1 $P przejscia.run > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/przejscia-koniec.log 2>&1
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koszt.log
