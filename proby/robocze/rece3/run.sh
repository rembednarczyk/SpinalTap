#!/bin/bash
# run.sh <main|po> <out> <cast> [pozy] [seeds]
SP=/tmp/claude-0/s/999399459739/scratchpad
[ $1 = main ] && W=$SP/rece3-main || W=/home/user/SpinalTap/.claude/worktrees/rece
cp $SP/rece3/zz-rece3.test.ts $W/packages/engine/test/; cd $W
rm -f $2; V_OUT=$2 V_CAST=$3 V_POZY=$4 V_SEEDS=${5:-1} VITEST_MAX_WORKERS=2 timeout ${T:-1500} pnpm exec vitest run packages/engine/test/zz-rece3.test.ts > $2.log 2>&1; tail -6 $2.log | grep -E 'Tests|Dur|FAIL'
