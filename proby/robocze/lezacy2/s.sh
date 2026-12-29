cd /home/user/SpinalTap/.claude/worktrees/lezacy2
VITEST_MAX_WORKERS=2 timeout 230 pnpm exec vitest run packages/engine/test/zz-l2-sonda.test.ts --silent=false > /tmp/claude-0/s/999399459739/scratchpad/lezacy2/$1.log 2>&1
grep -E "all [0-9]|Error|FAIL|passed|failed" /tmp/claude-0/s/999399459739/scratchpad/lezacy2/$1.log
