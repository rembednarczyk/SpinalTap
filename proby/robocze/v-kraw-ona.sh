S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v-kraw; V_OUT=$S/v-kraw-ruch.txt timeout 300 pnpm exec vitest run packages/sim/test/v-kraw-ruch.test.ts > $S/v-kraw-ruch.log 2>&1 &
cd $S/v-kraw; V_OUT=$S/v-kraw-ona-po.txt timeout 800 pnpm exec vitest run packages/sim/test/v-kraw-ona.test.ts > $S/v-kraw-ona-po.log 2>&1 &
wait
cd $S/v-kraw-baza; V_OUT=$S/v-kraw-ona-przed.txt timeout 800 pnpm exec vitest run packages/sim/test/v-kraw-ona.test.ts > $S/v-kraw-ona-przed.log 2>&1
echo k > $S/v-kraw-ona.done
