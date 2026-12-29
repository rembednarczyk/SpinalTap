#!/bin/bash
# prof.sh <nazwa> <plik> [cov]
cd ${WT:-/home/user/SpinalTap/.claude/worktrees/czasy}
D=/tmp/claude-0/s/999399459739/scratchpad/czasy; n=$1; f=$2; rm -rf $D/prof-$n; mkdir -p $D/prof-$n
C=""; [ "$3" = cov ] && C="--coverage --coverage.reportsDirectory=$D/cov-$n"
X="--execArgv=--cpu-prof --execArgv=--cpu-prof-dir=$D/prof-$n --execArgv=--cpu-prof-interval=5000"; [ "$4" = nop ] && X=""
VITEST_MAX_WORKERS=1 VITEST_COVERAGE_SHARD=1 TEST_TIME_OUTPUT=$D/t-$n.json /home/user/bin/seki-heavy timeout 1400 pnpm exec vitest run $C $X --reporter=verbose --reporter=./tools/test-time/src/reporter.ts $f > $D/$n.log 2>&1
echo exit $? >> $D/$n.log
