export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
V_TAG=PO V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/zz-seki.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki-po.log 2>&1
V_RE='Krakowskie|Jezuicka|Archidiak|Grodzka|Podwale' V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/szturch-po.txt /home/user/bin/seki-heavy timeout 890 pnpm exec vitest run packages/sim/test/zz-szturch.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/szturch-po.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-baza
V_TAG=PRZED V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/zz-seki.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki-przed.log 2>&1
