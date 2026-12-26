#!/bin/bash
# run.sh <wersja> <kto> [out]
S=/tmp/claude-0/s/999399459739/scratchpad/rece5
[ $1 = po ] && D=/home/user/SpinalTap/.claude/worktrees/rece || D=$S/$1
cd $D; export R5_WHO=$2 R5_OUT=$S/${3:-$1}.txt VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/zz-r5.test.ts > $S/${3:-$1}.log 2>&1; echo "$1 $2 rc=$?" >> $S/run.log
