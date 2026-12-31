#!/bin/bash
export VITEST_MAX_WORKERS=2
for d in po przed; do cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3c-$d; timeout 1000 pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/v-npc.ts --timeout 900 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/npc-$d > /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/npc-$d.log 2>&1; echo "npc-$d $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/bieg.stan; done
cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3c-po
run() { timeout 850 pnpm dowod $1 --files $2 --base 3ac20e700 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/dow-$3 > /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/dow-$3.log 2>&1; echo "$3 $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/bieg.stan; }
run "packages/sim/test/step-bands.test.ts packages/sim/test/flight-bends-walk.test.ts packages/sim/test/castle-stairs.test.ts" "packages/sim/src/content/lublin/terrain.ts" g2278
run packages/engine/test/steps-run.test.ts packages/engine/src/renderer/mapcity/steps-plan.ts g2277
run tools/osm-import/test/props-steps.test.ts tools/osm-import/src/props-steps.ts g2279
echo koniec4 >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/bieg.stan
