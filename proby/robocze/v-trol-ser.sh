#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v-trol-po; timeout 400 pnpm dowod packages/sim/test/trolley-ends.test.ts packages/sim/test/traffic-turns-made.test.ts packages/sim/test/van-people.test.ts packages/sim/test/van-wedge.test.ts --files packages/sim/src/content/traffic-junctions.ts packages/sim/src/content/traffic-merges.ts packages/sim/src/content/traffic-net.ts packages/sim/src/systems/ai/van-way.ts packages/sim/src/systems/traffic-yield.ts --base b66f8247f > $S/v-trol-dowod.log 2>&1; echo "kod $?" >> $S/v-trol-dowod.log
timeout 480 pnpm mutate $S/v-trol-mut.json --out $S/v-trol-mutout > $S/v-trol-mut.log 2>&1; echo "kod $?" >> $S/v-trol-mut.log
