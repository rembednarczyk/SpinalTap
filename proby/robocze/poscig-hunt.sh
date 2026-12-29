#!/bin/bash
# poscig-hunt.sh <etykieta>: pościg Tessen, 13 miejsc x 3 ziarna, autem i pieszo
S=/tmp/claude-0/s/999399459739/scratchpad; cd /tmp/claude-0/s/999399459739/scratchpad/poscig-wt; export VITEST_MAX_WORKERS=2; D=$S/poscig/$1; mkdir -p $D; export V_SEEDS=${V_SEEDS:-2101,4409,739}
r() { rm -f $D/$1.txt; V_PLACES="$2" V_OUT=$D/$1.txt timeout 860 pnpm exec vitest run packages/sim/test/zz-poscig-hunt.test.ts > $D/$1.log 2>&1; }
r huntA${N:-} '[["Probostwo",109,60,270],["Kapucynska",9,10,170],["Biernackiego",70,340,540],["Peowiakow",0,0,160],["3Maja",26,240,420],["Zolnierzy",22,0,180]]' &
r huntB${N:-} '[["Probostwo2",109,240,440],["Biernackiego2",70,100,300],["Zamkowy",60,0,160],["Chmielna",114,440,640],["Hipoteczna",119,0,130],["Chopina",120,0,170],["Narutowicza",8,90,250]]' &
wait; echo koniec > $D/koniec-hunt
