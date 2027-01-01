#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
while ! grep -q KONIEC2 $S/v-kop3-progress.txt; do sleep 2; done
for i in 1 2 3; do for r in zmiana rodzic main; do d=$S/v-kop3; [ $r != zmiana ] && d=$S/v-kop3-$r
 cd $d; OUTP=$S/v-kop3-out-$r.txt SH=0/1 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 110 node_modules/.bin/vitest run packages/engine/test/v-kop3-a.test.ts >$S/v-kop3-flog-$r-$i.txt 2>&1; echo "fill $r $i $? $(wc -l < $S/v-kop3-out-$r.txt) $(date +%T)" >> $S/v-kop3-progress.txt
done; done; echo KONIEC3 >> $S/v-kop3-progress.txt
