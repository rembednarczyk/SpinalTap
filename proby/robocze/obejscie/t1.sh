S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/obejscie; cd /home/user/SpinalTap/.claude/worktrees/obejscie; export VITEST_MAX_WORKERS=2
T=packages/sim/test
/home/user/bin/seki-heavy timeout 850 pnpm exec vitest run $T/round-cars.test.ts $T/strike-between-cars.test.ts $T/police-crew*.test.ts $T/vehicle-exit-prompt.test.ts $T/police-block*.test.ts $T/police-abandoned.test.ts $T/flight-chase.test.ts > $O/$1.log 2>&1; echo "kod $?" >> $O/$1.log
/home/user/bin/seki-heavy timeout 850 pnpm exec vitest run $T/police-unit-golden.test.ts $T/traffic-golden.test.ts $T/determinism-cars.test.ts > $O/$1g.log 2>&1; echo "kod $?" >> $O/$1g.log
