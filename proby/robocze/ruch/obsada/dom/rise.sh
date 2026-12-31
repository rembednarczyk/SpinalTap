#!/bin/bash
# rise.sh <out> <who list> [FULL]
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; P=tools/animations/src/porownaj
cp $O/dom/zz-rise.run.ts $P/; rm -f $1; OUT=$1 WHO=$2 FULL=${3:-1} timeout 220 pnpm exec vitest run --config $P/vitest.config.ts zz-rise > $1.log 2>&1; rm $P/zz-rise.run.ts; cat $1
