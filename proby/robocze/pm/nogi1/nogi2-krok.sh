#!/usr/bin/env bash
# nogi2-krok.sh <n>: pomiar, sonda i wejście w cios jednym wejściem do kolejki
P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; n=$1
cd /home/user/SpinalTap/.claude/worktrees/nogi
bash $P/mierz.sh $P/pomiar2$n sprint,sprint-stop,stop,cios
bash $P/sonda.sh $P/sonda2$n.txt > /dev/null
SONDA_OUT=$P/cios2$n.txt VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run packages/engine/test/nogi2-cios.test.ts 2>&1 | tail -6
cd $P; python3 nogi2-predkosc.py sprint 53,75 pomiar2$n > pred2$n.txt; python3 nogi2-predkosc.py sprint 113,145 pomiar2$n >> pred2$n.txt; python3 analiza.py pomiar2$n 0.12 > an2$n.txt
echo koniec $n
