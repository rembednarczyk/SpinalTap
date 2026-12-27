#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start3/po
R=packages/engine/src/renderer
timeout 580 pnpm dowod packages/engine/test/start-clothes.test.ts packages/engine/test/start-prep.test.ts packages/engine/test/start-pace-wiring.test.ts packages/engine/test/detail-tiles.test.ts packages/engine/test/file-retry.test.ts --files packages/engine/src/file-retry.ts $R/character-models.ts $R/character-views.ts $R/garment-assets.ts $R/garment-dress.ts $R/garment-wear.ts $R/loadout.ts $R/renderer-loading.ts $R/start-prep.ts --base f804ff741
