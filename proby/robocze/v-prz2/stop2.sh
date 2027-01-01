S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v-przewrot-po2; rm -f $S/v-prz2/stop-po.txt; OUTP=$S/v-prz2/stop-po.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-stop.test.ts 2>&1 | tail -n 4
OUTP=$S/v-prz2/zaw-po.txt /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-zawis.test.ts 2>&1 | tail -n 4; echo STOP2-GOTOWE
