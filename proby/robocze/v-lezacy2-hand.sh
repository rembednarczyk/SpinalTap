export VITEST_MAX_WORKERS=1 VCAST=kaito,hina,ripperdoc,ganger,mei,kiku
cd /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-wt && VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-hpo.json timeout 840 pnpm exec vitest run packages/engine/test/v-hand.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-hpo.log 2>&1 &
cd /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-base && VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-hprzed.json timeout 840 pnpm exec vitest run packages/engine/test/v-hand.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-hprzed.log 2>&1 &
wait
