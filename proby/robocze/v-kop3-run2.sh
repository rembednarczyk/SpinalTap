#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
while ! grep -q KONIEC $S/v-kop3-progress.txt; do sleep 2; done
for r in zmiana rodzic main; do for f in 60 30; do d=$S/v-kop3; [ $r != zmiana ] && d=$S/v-kop3-$r
 cd $d; OUTP=$S/v-kop3-sim-$r.txt FULL=true FPS=$f VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 110 node_modules/.bin/vitest run packages/engine/test/v-kop3-s.test.ts >$S/v-kop3-slog-$r-$f.txt 2>&1; echo "sim $r $f $? $(date +%T)" >> $S/v-kop3-progress.txt; done; done
cd $S/v-kop3-mut; F=packages/engine/src/renderer/clips/cut-blow.ts
m() { VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 110 node_modules/.bin/vitest run packages/engine/test/roll-landing.test.ts -t "$2" >$S/v-kop3-mut-$1.txt 2>&1; echo "mut $1 $? $(date +%T)" >> $S/v-kop3-progress.txt; }
K="she kicks in it"
m obie "$K"
sed -i 's/ \&\& !(begun \&\& rolls) \&\& / \&\& /' $F; git diff --stat >> $S/v-kop3-progress.txt; m bez-only "$K"; git checkout -- $F
sed -i 's/const held = cut.calm === ROLL_IN/const held = false \&\& cut.calm === ROLL_IN/' $F; git diff --stat >> $S/v-kop3-progress.txt; m bez-back "$K"; git checkout -- $F
m calosc ""
echo KONIEC2 >> $S/v-kop3-progress.txt
