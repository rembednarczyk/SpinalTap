cd /home/user/SpinalTap/.claude/worktrees/upadki
/home/user/bin/seki-heavy timeout 400 pnpm exec tsc --noEmit -p packages/engine 2>&1 | head -30; echo TSC
