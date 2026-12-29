export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-p3a3b-base && V_OUT=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/base.json timeout 400 pnpm exec vitest run packages/engine/test/v-p3a3b-sonda.test.ts
cd /tmp/claude-0/s/999399459739/scratchpad/v-p3a3b-wt && V_OUT=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/head.json timeout 400 pnpm exec vitest run packages/engine/test/v-p3a3b-sonda.test.ts
