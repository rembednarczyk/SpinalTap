S=/tmp/claude-0/s/999399459739/scratchpad
export VITEST_MAX_WORKERS=1
for w in po przed; do cd $S/v-kop4-$w
V_REC=$S/v-kop4-rec.json V_OUT=$S/v-kop4d-$w.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-kop4d.test.ts > $S/v-kop4d-$w.log 2>&1; echo "kod $?" >> $S/v-kop4d-$w.log; done
bash $S/v-kop4-run2.sh
