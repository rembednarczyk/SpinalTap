S=/tmp/claude-0/s/999399459739/scratchpad
for w in HEAD baza main; do for f in 60 30; do ( cd $S/v-kop7-$w; OUTP=$S/v-kop7-sim-$w.txt FULL=true FPS=$f VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 850 node_modules/.bin/vitest run packages/engine/test/v-kop7-s.test.ts > $S/v-kop7-sim-$w.$f.log 2>&1 ) & done; wait; done; echo KONIEC-SIM
