S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kraweznik
timeout 300 pnpm exec vitest run packages/sim/test/police-solids.test.ts packages/sim/test/police-turn-back.test.ts packages/sim/test/police-kerb-solids.test.ts > $S/kraweznik-t3.log 2>&1
