#!/bin/bash
# $1 = tor: lista "wersja:kawalek"
S=/tmp/claude-0/s/999399459739/scratchpad; L=$1; shift
for x in "$@"; do r=${x%:*}; i=${x#*:}; cd $S/v-kop4-$r
 OUTP=$S/v-kop4-out-$r-$i.txt SH=$i/6 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 200 node_modules/.bin/vitest run packages/engine/test/v-kop4-a.test.ts >$S/v-kop4-log-$r-$i.txt 2>&1; echo "$r $i $? $(date +%T)" >> $S/v-kop4-progress.txt; done
echo KONIEC $L >> $S/v-kop4-progress.txt
