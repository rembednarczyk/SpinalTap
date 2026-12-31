#!/bin/bash
# sp.sh <wynik>: sonda spódnicy (KTO RUCHY KOL OD WIERSZE w środowisku)
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; P=tools/animations/src/porownaj
cp $O/dom/zz-dom.run.ts $P/zz-dom.run.ts; OUT=$O/dom/$1 timeout ${T:-220} pnpm exec vitest run --config $P/vitest.config.ts zz-dom > $O/dom/$1.log 2>&1; k=$?; rm $P/zz-dom.run.ts; [ $k = 0 ] || { echo "kod $k"; tail -25 $O/dom/$1.log; }
