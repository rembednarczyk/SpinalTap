S=/tmp/claude-0/s/999399459739/scratchpad
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
for w in po przed; do cd $S/v-kop4-$w
V_OUT=$S/v-kop4-$w.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-kop4.test.ts > $S/v-kop4-$w.log 2>&1; echo "kod $?" >> $S/v-kop4-$w.log; done
cd $S/v-kop4-po
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/{kick-sprint,move-clips,fpp-kick,roll-landing}.test.ts packages/app/test/melee-moves-picture.test.ts > $S/v-kop4-testy.log 2>&1; echo "kod $?" >> $S/v-kop4-testy.log
echo koniec >> $S/v-kop4-testy.log
