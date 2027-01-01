S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for w in po przed; do cd $S/v-przewrot-$w; rm -f $S/v-prz/sim-$w.txt; OUTP=$S/v-prz/sim-$w.txt timeout 1600 pnpm exec vitest run packages/engine/test/v-sim-probe.test.ts > $S/v-prz/sim-$w.log 2>&1; done; echo GOTOWE >> $S/v-prz/sim-przed.log
