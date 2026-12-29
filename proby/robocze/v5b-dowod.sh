S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad5b; export VITEST_MAX_WORKERS=2; P=packages/sim
timeout 420 pnpm dowod $P/test/police-turn-short.test.ts $P/test/police-wait-by.test.ts $P/test/police-corner-streets.test.ts $P/test/police-unit-golden.test.ts --files $P/src/systems/police-stages.ts --base origin/main --out $S/v5b/dow1 > $S/v5b/dow1.log 2>&1
timeout 200 pnpm dowod tools/glitch-scan/test/lane-clear.test.ts --files tools/glitch-scan/test/lane-clear.ts --base origin/main --out $S/v5b/dow2 > $S/v5b/dow2.log 2>&1
timeout 250 pnpm exec vitest run $P/test/tessen-hunt-seats.test.ts $P/test/tessen-hunt-trail.test.ts > $S/v5b/hunt.log 2>&1
V_S0=100 V_OUT=$S/v5b/by-100.txt timeout 200 pnpm exec vitest run $P/test/zz-v5-by.test.ts > $S/v5b/by-100.log 2>&1
echo koniec3 >> $S/v5b/done.txt
