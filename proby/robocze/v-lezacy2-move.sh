export VITEST_MAX_WORKERS=1 VCAST=kaito,hina,ripperdoc,ganger,mei,kiku
cd /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-wt && VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-po.json timeout 840 pnpm exec vitest run packages/engine/test/v-move.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-po.log 2>&1 &
cd /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-base && VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-przed.json timeout 840 pnpm exec vitest run packages/engine/test/v-move.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-lezacy2-przed.log 2>&1 &
wait
