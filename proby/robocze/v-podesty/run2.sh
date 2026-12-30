cd /tmp/claude-0/s/999399459739/scratchpad/v-podesty-wt; export VITEST_MAX_WORKERS=2
timeout 200 pnpm -s dowod packages/sim/test/castle-stairs.test.ts packages/engine/test/steps-norm.test.ts --files packages/sim/src/content/lublin/terrain.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-podesty/d849 | cut -c1-260
timeout 200 pnpm -s dowod packages/engine/test/steps-norm.test.ts --files packages/engine/src/renderer/mapcity/steps-flight.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-podesty/d2276 | cut -c1-260
timeout 600 pnpm -s mutate /tmp/claude-0/s/999399459739/scratchpad/v-podesty/mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-podesty/mut | cut -c1-260 | tail -40
timeout 200 pnpm exec vitest run packages/sim/test/fine-ground.test.ts packages/core/test/terrain-fine.test.ts packages/engine/test/terrain-fine.test.ts packages/engine/test/ground-cut.test.ts 2>&1 | tail -40 | cut -c1-200
