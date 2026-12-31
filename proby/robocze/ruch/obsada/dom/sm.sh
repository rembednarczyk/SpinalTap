#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; P=tools/animations/src/porownaj
cp $O/dom/zz-sm.run.ts $P/; OUT=$1 timeout 220 pnpm exec vitest run --config $P/vitest.config.ts zz-sm > $1.log 2>&1; rm $P/zz-sm.run.ts
