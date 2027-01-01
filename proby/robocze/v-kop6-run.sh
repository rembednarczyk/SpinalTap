S=/tmp/claude-0/s/999399459739/scratchpad
for w in HEAD main baza; do cd $S/v-kop6-$w; rm -f $S/v-kop6-out-$w.txt
for i in 0 1; do OUTP=$S/v-kop6-out-$w.txt SH=$i/2 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 800 node_modules/.bin/vitest run packages/engine/test/v-kop6-p.test.ts > $S/v-kop6-$w.$i.log 2>&1 & done; wait; echo KONIEC $w; done
