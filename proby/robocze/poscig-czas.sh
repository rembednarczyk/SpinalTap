#!/bin/bash
# poscig-czas.sh: czas procesora na krok, na zmianę baza (cabd4013f) i gałąź; na końcu 104 ustawienia na gałęzi
S=/tmp/claude-0/s/999399459739/scratchpad; W=$S/poscig-wt; cd $W; rm -f $S/poscig/czas.txt
for r in 1 2 3; do for t in baza po; do
if [ $t = baza ]; then git checkout -q cabd4013f -- packages/sim/src && git clean -fdq packages/sim/src; else $S/poscig-sync.sh; fi
V_TAG=$t V_OUT=$S/poscig/czas.txt VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run packages/sim/test/zz-poscig-czas.test.ts > $S/poscig/czas.log 2>&1; done; done; $S/poscig-sync.sh; echo koniec >> $S/poscig/czas.txt
