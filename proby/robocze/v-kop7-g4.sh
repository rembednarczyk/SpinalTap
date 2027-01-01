S=/tmp/claude-0/s/999399459739/scratchpad
r(){ w=$1; sh=$2; sets=$3; o=$4; ( cd $S/v-kop7-$w; OUTP=$S/v-kop7-$o.txt SETS="$sets" NPCW=0.45 SH=$sh VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 800 node_modules/.bin/vitest run packages/engine/test/v-kop7-g4.test.ts > $S/v-kop7-g4-$o.log 2>&1 ); }
r main 0/4 '^(LOT|CIETE|N[GF])' g-main & ( r HEAD 0/1 '^(ID|POZNO|NAST)' id-HEAD; r main 0/1 '^(POZNO|NAST)' g-main; r main 2/4 '^(LOT|CIETE|N[GF])' g-main ) & wait; echo KONIEC-G4
