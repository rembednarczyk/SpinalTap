S=/tmp/claude-0/s/999399459739/scratchpad
for w in HEAD baza main; do for i in 0 1; do ( cd $S/v-kop7-$w; OUTP=$S/v-kop7-g-$w.txt NPCW=0.45 SH=$i/2 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 850 node_modules/.bin/vitest run packages/engine/test/v-kop7-g.test.ts > $S/v-kop7-g-$w.$i.log 2>&1 ) & done; wait; done; echo KONIEC-G
