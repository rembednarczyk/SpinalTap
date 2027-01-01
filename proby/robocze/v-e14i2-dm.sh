cd /tmp/claude-0/s/999399459739/scratchpad/v-e14i2; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 300 pnpm dowod packages/engine/test/carry-gear.test.ts --files packages/engine/src/renderer/garment-dress.ts packages/engine/src/renderer/garment-wear.ts packages/engine/src/renderer/loadout.ts --base 35c76959f --out /tmp/claude-0/s/999399459739/scratchpad/v-e14i2-dowod-r2
/home/user/bin/seki-heavy timeout 300 pnpm dowod packages/engine/test/carry-wiring.test.ts packages/engine/test/carry-gear.test.ts --files packages/engine/src/renderer/character-views.ts packages/engine/src/renderer/garment-dress.ts packages/engine/src/renderer/garment-wear.ts packages/engine/src/renderer/garment-assets.ts packages/engine/src/renderer/character-kit.ts packages/engine/src/renderer/loadout.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-e14i2-dowod
/home/user/bin/seki-heavy timeout 800 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-e14i2-mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-e14i2-mut
/home/user/bin/seki-heavy timeout 200 pnpm exec vitest run tools/code-health/test
echo KONIEC
