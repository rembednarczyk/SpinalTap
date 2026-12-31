#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; P=tools/animations/src/porownaj
cp $O/dom/zz-tlum.run.ts $P/; OUT=$O/dom/tlum2.txt $O/sam.sh timeout 600 pnpm exec vitest run --config $P/vitest.config.ts zz-tlum > $O/dom/tlum2.log 2>&1; rm $P/zz-tlum.run.ts
