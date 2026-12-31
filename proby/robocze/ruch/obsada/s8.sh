#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; export VITEST_MAX_WORKERS=2
while ! grep -q GOTOWE $S/s5.log; do sleep 5; done
CZAS=1 KTO=ume,sachiko,kiku RUCHY=chod,bieg,wstawanie-powalony WIERSZE=1 OD=0.4 $S/s.sh s8.txt; echo S8
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2 --obsada"
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 26,27; echo N1
$S/sam.sh timeout 900 $F --kolumna nowe --ujecia 7,9,28,29,30; echo N2
T=packages/engine/test
$S/sam.sh timeout 800 pnpm exec vitest run $T/{cloth-wiring,skirt-under,arm-clip-cloth,model-figure-ume,upper-fit,skin-under,skin-through}.test.ts > $S/t8a.log 2>&1; echo "T1 $?"
$S/sam.sh timeout 800 pnpm exec vitest run $T/{arm-room,arm-rest,arm-lean,arm-limp,arm-jog,arm-body,cloth-room,model-still-body,seated-walk,motion-others}.test.ts > $S/t8b.log 2>&1; echo "T2 $?"; echo GOTOWE
