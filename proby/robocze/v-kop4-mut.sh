#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-kop4-mut; C=packages/engine/src/renderer/clips
while [ $(grep -c KONIEC $S/v-kop4-progress.txt) -lt 1 ]; do sleep 2; done
m() { git diff --stat >> $S/v-kop4-mut-progress.txt; VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 200 node_modules/.bin/vitest run packages/engine/test/roll-landing.test.ts -t "nothing of the roll under the kick" >$S/v-kop4-mut-$1.txt 2>&1; echo "mut $1 $? $(date +%T)" >> $S/v-kop4-mut-progress.txt; git checkout -- packages; }
m obie
sed -i 's/landingRollAt(rig) !== null ? 0 : rig.airBlend/landingRollAt(rig) !== null ? rig.airBlend : rig.airBlend/' $C/move-clips.ts; m bez1
sed -i 's/ \&\& !rollCovered(rig))/ \&\& !(rollCovered(rig) \&\& false))/' $C/full-feet.ts; m bez2
echo KONIECMUT >> $S/v-kop4-mut-progress.txt
