cd /home/user/SpinalTap/.claude/worktrees/kucanie
VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/engine/test/zz-sonda.test.ts 2>&1 | grep -E "LAND|DODGE|Error|ROZN|KOSZT|Tests |PLIK" | cut -c1-220
cat /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/sonda.out; rm -f /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/sonda.out
