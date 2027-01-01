S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; cd $S/v-kop6-$w; rm -f $S/v-kop6-sim-$w.txt
for f in 60 30; do OUTP=$S/v-kop6-sim-$w.txt FULL=true FPS=$f VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 600 node_modules/.bin/vitest run packages/engine/test/v-kop6-s.test.ts > $S/v-kop6-sim-$w.$f.log 2>&1 & done; wait; echo KONIEC-SIM $w
