S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kraweznik; rm -f $S/kraweznik-pz.txt
V_C='[60,90,50,739,722,203,5]' V_OUT=$S/kraweznik-pz.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas21.test.ts
