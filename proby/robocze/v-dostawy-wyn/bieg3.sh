cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
V_TAG=PO2 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/zz-seki2.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/seki-po2.log 2>&1
