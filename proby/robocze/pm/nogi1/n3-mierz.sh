P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; cd /home/user/SpinalTap/.claude/worktrees/nogi; mkdir -p $P/$1
NOGI_OUT=$P/$1 NOGI_SYT=$2 VITEST_MAX_WORKERS=2 timeout 600 pnpm exec vitest run packages/app/test/nogi1-pomiar.test.ts 2>&1 | grep -E "Tests|rror" | head
