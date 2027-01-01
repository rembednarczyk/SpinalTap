S=/tmp/claude-0/s/999399459739/scratchpad
for w in HEAD baza main; do ( cd $S/v-kop7-$w; OUTP=$S/v-kop7-sim2-$w.txt FULL=true FPS=60 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 700 node_modules/.bin/vitest run packages/engine/test/v-kop7-s2.test.ts > $S/v-kop7-sim2-$w.log 2>&1 ) & done; wait; echo KONIEC-SIM2
