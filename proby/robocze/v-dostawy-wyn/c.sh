export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
V_RE='Grodzka|Rynek' V_CO=4 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/trasy2-po.txt timeout 270 pnpm exec vitest run packages/sim/test/zz-trasy.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/trasy2-po.log 2>&1
V_TAG=PO2 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki.txt timeout 200 pnpm exec vitest run packages/sim/test/zz-seki2.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki-po2.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-baza
V_TAG=PRZED V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki.txt timeout 200 pnpm exec vitest run packages/sim/test/zz-seki.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki-przed.log 2>&1
V_TAG=PRZED V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/grodzka0.txt timeout 100 pnpm exec vitest run packages/sim/test/zz-grodzka.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/grodzka0.log 2>&1
