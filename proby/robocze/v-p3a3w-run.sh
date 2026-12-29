cd /tmp/claude-0/s/999399459739/scratchpad/v-p3a3w; VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-p3a3w-probe.json timeout 600 pnpm exec vitest run packages/engine/test/v-probe.test.ts 
VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-p3a3w-hash1.json timeout 400 pnpm exec vitest run packages/engine/test/v-hash.test.ts
cd /tmp/claude-0/s/999399459739/scratchpad/v-p3a3w-base; VOUT=/tmp/claude-0/s/999399459739/scratchpad/v-p3a3w-hash0.json timeout 400 pnpm exec vitest run packages/engine/test/v-hash.test.ts
