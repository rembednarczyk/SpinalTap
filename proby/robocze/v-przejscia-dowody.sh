#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-przejscia
timeout 800 pnpm dowod packages/sim/test/flight-deck-edge.test.ts --files packages/sim/src/systems/ai/straight-walk.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-przejscia-dowod9 > /tmp/claude-0/s/999399459739/scratchpad/v-przejscia-dowod9.log 2>&1
timeout 800 pnpm dowod packages/sim/test/scene-block-pedestals.test.ts --files packages/sim/src/content/scene-blocks.ts packages/sim/src/content/scene-blocks.generated.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-przejscia-dowod10 > /tmp/claude-0/s/999399459739/scratchpad/v-przejscia-dowod10.log 2>&1
