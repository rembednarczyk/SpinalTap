S=/tmp/claude-0/s/999399459739/scratchpad
r(){ w=$1; sh=$2; sets=$3; o=$4; ( cd $S/v-kop7-$w; OUTP=$S/v-kop7-g-$w.txt SETS="$sets" NPCW=0.45 SH=$sh VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 850 node_modules/.bin/vitest run packages/engine/test/v-kop7-g2.test.ts > $S/v-kop7-g2-$w.$o.log 2>&1 ); }
r main 0/2 '^(LOT|CIETE|NAST|N|POZNO)' 0 & r main 1/2 '^(LOT|CIETE|NAST|N|POZNO)' 1 &
( r HEAD 0/1 POZNO 0; r baza 0/1 '^(ID|POZNO|NAST)' 0; echo ID-gotowe; r baza 0/3 '^(LOT|CIETE|N[GF])' 1 ) & wait; echo KONIEC-G2
