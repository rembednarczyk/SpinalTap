S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for i in 1 2; do for w in main po; do cd $S/v2-grzezna-$w; echo "== $w"; timeout 200 pnpm exec vitest run packages/sim/test/police-over-tiles.test.ts --no-fsModuleCache 2>&1 | grep -aE "✓|×|Tests|Duration|ms$"; done; done
