S=/tmp/claude-0/s/999399459739/scratchpad
export VITEST_MAX_WORKERS=2
for w in po przed; do cd $S/v-kop4-$w
V_OUT=$S/v-kop4b-$w.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-kop4b.test.ts > $S/v-kop4b-$w.log 2>&1; echo "kod $?" >> $S/v-kop4b-$w.log; done
cd $S/v-kop4-przed
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/kick-sprint.test.ts > $S/v-kop4-dowod.log 2>&1; echo "kod $?" >> $S/v-kop4-dowod.log
cd $S/v-kop4-po
V_REC=$S/v-kop4-rec.json V_OUT=$S/v-kop4d-heavy-po.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-kop4d.test.ts -t heavy > $S/v-kop4d-heavy-po.log 2>&1
echo koniec > $S/v-kop4-koniec.txt
