#!/bin/bash
# poscig-put.sh <etykieta>: 104 ustawień kontroli #2181 (Seki staje przy punkcie zawracania, wóz już tam jest)
S=/tmp/claude-0/s/999399459739/scratchpad; cd /tmp/claude-0/s/999399459739/scratchpad/poscig-wt; export VITEST_MAX_WORKERS=2; D=$S/poscig/$1; mkdir -p $D
r() { rm -f $D/$1.txt; V_AT="$2" V_SEED=$3 V_OUT=$D/$1.txt timeout 800 pnpm exec vitest run packages/sim/test/zz-poscig-put.test.ts > $D/$1.log 2>&1; }
( V_KATY=0,45,90,135,180,225,270,315 V_ODL=1.8,2.2,2.6,3.2 V_R=${R1:-2} r putkap '[9,20,-25,164,-211.1]' 4409 ) &
( export V_KATY=0,60,120,180,240,300 V_ODL=2.2,3.2 V_R=${R2:-1.5}
r p996 '[82,20,-15,996,591]' 2101; r p143 '[9,20,-15,143,-98]' 2203; r p304 '[118,20,-15,-304,-226]' 2101; r p670 '[60,20,-15,670,160]' 2203; r p177 '[27,186,70,-177,229]' 2417; r p319 '[105,235,170,319,297]' 2609 ) &
wait; echo koniec > $D/koniec
