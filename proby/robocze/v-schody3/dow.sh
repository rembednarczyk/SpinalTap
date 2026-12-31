#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-schody3-po; export VITEST_MAX_WORKERS=2
run() { timeout 850 pnpm dowod "$1" --files $2 --base origin/main --out $S/v-schody3/dow-$3 > $S/v-schody3/dow-$3.log 2>&1; echo "$3 $?" >> $S/v-schody3/dow.stan; }
run packages/sim/test/step-bands.test.ts packages/sim/src/content/lublin/terrain.ts g2278
run packages/engine/test/steps-run.test.ts packages/engine/src/renderer/mapcity/steps-plan.ts g2277
run tools/osm-import/test/props-steps.test.ts tools/osm-import/src/props-steps.ts g2279
echo koniec >> $S/v-schody3/dow.stan
