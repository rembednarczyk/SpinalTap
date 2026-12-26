S=/tmp/claude-0/s/999399459739/scratchpad; R=$S/p1d-r3
while ! tail -2 $R/e2e.log 2>/dev/null | grep -q load || ! grep -q "^kod" $R/e2e.log; do sleep 3; done
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 7000 pnpm gates --keep-dist > $R/gates.log 2>&1; echo "kod $?" >> $R/gates.log
