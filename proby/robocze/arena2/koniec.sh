cd /home/user/SpinalTap/.claude/worktrees/arena2
GATES_TSC_JOBS=2 pnpm gates --only code-health; echo "kod gates $?"
pnpm build > /tmp/claude-0/s/999399459739/scratchpad/arena2/build.log 2>&1; echo "kod build $?"
timeout 600 pnpm e2e e2e/arena.spec.ts; echo "kod e2e $?"
