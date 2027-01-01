S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
run(){ cd $S/v-przewrot-$1; rm -f $S/v-prz2/stop-$1.txt; OUTP=$S/v-prz2/stop-$1.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-stop.test.ts 2>&1 | tail -n 4; }
run przed
while ! grep -q MUT-GOTOWE $S/v-prz2/bezT.log 2>/dev/null; do sleep 4; done
run po; echo STOP-GOTOWE
