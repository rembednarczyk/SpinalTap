S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for w in v2-p3a3w v2-p3a3w-base; do cd $S/$w; V2OUT=$S/$w-probe2.json timeout 300 pnpm exec vitest run packages/engine/test/v2-probe2.test.ts 2>&1 | tail -15; done
