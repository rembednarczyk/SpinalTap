#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; N=3
for i in $(seq 0 $((N-1))); do for r in zmiana rodzic main; do
 d=$S/v-kop3; [ $r != zmiana ] && d=$S/v-kop3-$r
 cd $d; OUTP=$S/v-kop3-out-$r.txt SH=$i/$N VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 110 node_modules/.bin/vitest run packages/engine/test/v-kop3-a.test.ts >$S/v-kop3-log-$r-$i.txt 2>&1; echo "$r $i $? $(date +%T)" >> $S/v-kop3-progress.txt
done; done; echo KONIEC >> $S/v-kop3-progress.txt
