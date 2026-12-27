P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; cd /home/user/SpinalTap/.claude/worktrees/nogi
SONDA_OUT=$P/cios2$1.txt VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run packages/engine/test/nogi2-cios.test.ts 2>&1 | grep -E "Tests|rror"
VITEST_MAX_WORKERS=2 timeout 850 pnpm exec vitest run $(grep -rlE "clips/|animateRig|stance-rig" packages/engine/test --include=*.test.ts | grep -v nogi) > $P/testy2$1.log 2>&1; grep -E "FAIL|Tests |Files " $P/testy2$1.log | sort -u | cut -c1-220
echo koniec
