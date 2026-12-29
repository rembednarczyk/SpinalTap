cd /home/user/SpinalTap/.claude/worktrees/zdobienia; L=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c/r3-t1.log
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/facade2077*.test.ts packages/engine/test/wall-*.test.ts packages/engine/test/worn*.test.ts packages/engine/test/town-walls*.test.ts > $L 2>&1
grep -aE "FAIL|AssertionError|Tests " $L | cut -c1-240 | sort -u | head -8; sed 's/\x1b\[[0-9;]*m//g' $L | grep -aE '^ *[-+] ' | cut -c1-230 | head -${1:-14}
