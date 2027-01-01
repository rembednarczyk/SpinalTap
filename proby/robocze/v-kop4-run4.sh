S=/tmp/claude-0/s/999399459739/scratchpad
export VITEST_MAX_WORKERS=1
for w in po przed; do cd $S/v-kop4-$w
V_OUT=$S/v-kop4e-$w.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-kop4e.test.ts > $S/v-kop4e-$w.log 2>&1; done
