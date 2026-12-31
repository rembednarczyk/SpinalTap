cd /home/user/SpinalTap/.claude/worktrees/cien2
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run $(cat /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/testy.lst) > /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/testy5.log 2>&1; echo KONIEC $? >> /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/testy5.log
