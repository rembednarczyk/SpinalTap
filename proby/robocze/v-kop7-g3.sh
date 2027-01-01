S=/tmp/claude-0/s/999399459739/scratchpad
for w in HEAD main baza; do ( cd $S/v-kop7-$w; OUTP=$S/v-kop7-g-$w.txt SETS=UNIK NPCW=0.45 SH=0/1 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 600 node_modules/.bin/vitest run packages/engine/test/v-kop7-g3.test.ts > $S/v-kop7-g3-$w.log 2>&1 ) & done; wait; echo KONIEC-G3
