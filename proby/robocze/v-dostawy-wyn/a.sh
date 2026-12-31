export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
V_RE='Grodzka|Krakowskie|Rynek|Jezuicka' V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/trasy-po.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-trasy.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/trasy-po.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-baza
V_TAG=PRZED V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/klin0.txt timeout 120 pnpm exec vitest run packages/sim/test/zz-klin.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/klin0.log 2>&1
V_RE='Grodzka|Krakowskie|Rynek|Jezuicka' V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/trasy-przed.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-trasy.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/trasy-przed.log 2>&1
