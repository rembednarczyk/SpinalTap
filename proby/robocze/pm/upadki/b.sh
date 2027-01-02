cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; rm -f $K/b.txt
SONDA_OUT=$K/b.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/_sonda-b.test.ts --testTimeout 300000 2>&1 | grep -E 'rror|passed|fail'; echo SONDA
