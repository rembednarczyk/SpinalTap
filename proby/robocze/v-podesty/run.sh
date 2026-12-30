cd /tmp/claude-0/s/999399459739/scratchpad/v-podesty-$1; export VITEST_MAX_WORKERS=2
for k in $2; do timeout 800 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-podesty/v-podesty-$k-$1.ts --out /tmp/claude-0/s/999399459739/scratchpad/v-podesty/$k-$1 --timeout 700 --no-lock 2>&1 | tail -15; done
