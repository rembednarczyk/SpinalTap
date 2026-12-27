cd /home/user/SpinalTap/.claude/worktrees/radiowoz2; S=/tmp/claude-0/s/999399459739/scratchpad
/home/user/bin/seki-heavy pnpm exec tsc --noEmit -p packages/sim > $S/rad2-tsc.log 2>&1; echo "tsc $?" >> $S/rad2-tsc.log
L=$(ls packages/sim/test/{police,traffic,determinism}*.test.ts)
set -- $L; n=0
while [ $# -gt 0 ]; do B="${@:1:25}"; shift $(( $# < 25 ? $# : 25 )); n=$((n+1)); VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $B > $S/rad2-tests-$n.log 2>&1; echo "rc $?" >> $S/rad2-tests-$n.log; done
echo ALL > $S/rad2-tests-done
