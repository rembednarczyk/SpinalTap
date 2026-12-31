#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
T="packages/sim/test/trasa-podziemna.test.ts packages/sim/test/lamps-on-walls.test.ts packages/engine/test/map-ground-golden.test.ts tools/code-health/test/god-objects.test.ts"
for d in przed po; do cd $S/v-schody3-$d; VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run $T > $S/v-schody3/pad-$d.log 2>&1; echo "pad $d $?" >> $S/v-schody3/pad.stan; done
