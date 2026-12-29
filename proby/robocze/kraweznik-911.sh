S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kraweznik; sed 's/i % 60 === 0/i % 20 === 0/' packages/sim/test/kraweznik-czas.test.ts > packages/sim/test/kraweznik-czas20.test.ts
V_C='[29,114,60,911,62,315,5]' V_OUT=$S/kraweznik-911n.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas20.test.ts
