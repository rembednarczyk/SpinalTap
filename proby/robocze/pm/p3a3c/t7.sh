cd /home/user/SpinalTap/.claude/worktrees/zdobienia; L=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c/r7-t.log
VITEST_MAX_WORKERS=2 timeout 110 pnpm exec vitest run packages/engine/test/facade2077.test.ts packages/engine/test/facade2077-inserts.test.ts packages/engine/test/facade2077-crown*.test.ts packages/engine/test/facade2077-cell.test.ts packages/engine/test/wall-*.test.ts > $L 2>&1
grep -aE "FAIL|AssertionError|Tests |Error:" $L | sort -u | cut -c1-260 | head -12; sed 's/\x1b\[[0-9;]*m//g' $L | grep -aE '^ *[-+] ' | cut -c1-200 | head -10
