S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kraweznik
V_C='[27,185,70,941,-177,229,5]' V_OUT=$S/kraweznik-941c.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas20.test.ts
