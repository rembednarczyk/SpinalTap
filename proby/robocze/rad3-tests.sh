S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz2
VITEST_MAX_WORKERS=2 timeout 1500 pnpm exec vitest run packages/sim/test/police packages/sim/test/traffic packages/sim/test/determinism > $S/rad3-tests.log 2>&1; echo "rc $?" >> $S/rad3-tests.log
