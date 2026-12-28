cd /home/user/SpinalTap/.claude/worktrees/pauza
VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates --out /tmp/claude-0/s/999399459739/scratchpad/pauza-gates > /tmp/claude-0/s/999399459739/scratchpad/pauza-gates.log 2>&1
echo "gates kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/pauza-gates.log
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 3000 pnpm exec vitest run packages/app > /tmp/claude-0/s/999399459739/scratchpad/pauza-app.log 2>&1
echo "app kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/pauza-app.log
