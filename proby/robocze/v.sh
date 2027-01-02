cd /home/user/SpinalTap/.claude/worktrees/kucanie
timeout 110 pnpm exec vitest run --root . packages/engine/test/crouch-{start,steps,turn,parts}.test.ts > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/a.log 2>&1;  grep -E "AssertionError|Tests|FAIL|^ *[-+] +\"" /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/a.log| cut -c1-170 | head ${1:--20}
