#!/bin/bash
# par.sh <kto> <V> <P> <out>
S=/tmp/claude-0/s/999399459739/scratchpad/rece5; cd /home/user/SpinalTap/.claude/worktrees/rece
export R5_WHO=$1 R5_V=$2 R5_P=$3 R5_OUT=$S/$4.txt VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/zz-r5p.test.ts > $S/$4.log 2>&1; echo "$4 rc=$?"
