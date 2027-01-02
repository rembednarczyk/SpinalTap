cd /home/user/SpinalTap/.claude/worktrees/kucanie; P=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
V_OUT=$P/hit-$1.txt timeout 110 pnpm exec vitest run packages/engine/test/zz-hit.test.ts 2>&1 | grep -E "Error|Tests "
