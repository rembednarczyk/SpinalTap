S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-limity-wt
pnpm dowod packages/engine/test/file-limit.test.ts packages/app/test/model-manifest-retry.test.ts --files packages/engine/src/file-retry.ts packages/engine/src/renderer/model-fetch.ts packages/engine/src/index.ts packages/app/src/model-manifest.ts --base be2f5344f --out $S/v-limity-d38
pnpm dowod packages/engine/test/preview-warm.test.ts packages/engine/test/model-bytes.test.ts --files packages/engine/src/renderer/preview-stage.ts --base be2f5344f --out $S/v-limity-d40
pnpm dowod packages/engine/test/menu-and-garment-retry.test.ts --files packages/engine/src/renderer/garment-wear.ts packages/engine/src/renderer/garment-assets.ts --base be2f5344f --out $S/v-limity-d41
