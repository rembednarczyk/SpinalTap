cd /home/user/SpinalTap/.claude/worktrees/radiowoz
GATES_TSC_JOBS=2 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm gates --only typecheck,lint --out /tmp/claude-0/s/999399459739/scratchpad/radiowoz-gates-r2 > /tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/r2/gates.log 2>&1; echo "rc $?" >> /tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/r2/gates.log
