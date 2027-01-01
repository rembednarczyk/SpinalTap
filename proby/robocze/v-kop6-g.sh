S=/tmp/claude-0/s/999399459739/scratchpad
for w in HEAD baza main; do cd $S/v-kop6-$w; rm -f $S/v-kop6-g-$w.txt; OUTP=$S/v-kop6-g-$w.txt NPCW=0.45 SH=0/1 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 300 node_modules/.bin/vitest run packages/engine/test/v-kop6-g.test.ts > $S/v-kop6-g-$w.log 2>&1 & done; wait; echo KONIEC-G
