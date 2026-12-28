export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-koiw-wt
PROBE=/tmp/claude-0/s/999399459739/scratchpad/v-koiw-po.txt timeout 200 pnpm exec vitest run packages/engine/test/v-koiw-sonda.test.ts
PROBE=/tmp/claude-0/s/999399459739/scratchpad/v-koiw-sign.txt timeout 200 pnpm exec vitest run packages/engine/test/v-koiw-sonda2.test.ts
cd /tmp/claude-0/s/999399459739/scratchpad/v-koiw-base
PROBE=/tmp/claude-0/s/999399459739/scratchpad/v-koiw-przed.txt timeout 200 pnpm exec vitest run packages/engine/test/v-koiw-sonda.test.ts
