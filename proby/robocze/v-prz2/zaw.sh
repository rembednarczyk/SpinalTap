S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; while ! grep -q SERIA-GOTOWE $S/v-prz2/seria.log; do sleep 5; done
cd $S/v-przewrot-przed; rm -f $S/v-prz2/zaw-*.txt
OUTP=$S/v-prz2/zaw-przed.txt /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-zawis.test.ts 2>&1 | tail -n 5
while ! grep -q MUT-GOTOWE $S/v-prz2/bezT.log 2>/dev/null; do sleep 5; done
cd $S/v-przewrot-po; OUTP=$S/v-prz2/zaw-po.txt /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-zawis.test.ts 2>&1 | tail -n 5; echo ZAW-GOTOWE
