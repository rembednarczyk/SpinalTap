S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v-prz3-$1; rm -f $S/v-prz3/k3-$1.txt $S/v-prz3/land-$1.txt
OUTP=$S/v-prz3/k3-$1.txt timeout 1500 pnpm exec vitest run packages/engine/test/v-k3.test.ts 2>&1 | tail -n 12
[ $1 = wt ] && OUTP=$S/v-prz3/land-wt.txt timeout 600 pnpm exec vitest run packages/engine/test/v-land.test.ts 2>&1 | tail -n 5
echo GOTOWE
