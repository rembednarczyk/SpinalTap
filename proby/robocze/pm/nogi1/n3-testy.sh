P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; cd /home/user/SpinalTap/.claude/worktrees/nogi
VITEST_MAX_WORKERS=2 timeout 850 pnpm exec vitest run $(grep -rlE "clips/|animateRig|stance-rig|character-deaths|character-views|ropped-weapons" packages/engine/test packages/app/test --include=*.test.ts | grep -v nogi) > $P/testy3.log 2>&1; grep -E "FAIL|Tests |Files " $P/testy3.log | sort -u | cut -c1-220
bash $P/sonda.sh $P/sonda3.txt >/dev/null; echo koniec
