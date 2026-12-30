#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/podesty-wt
export VITEST_MAX_WORKERS=2
pnpm -s sonda $S/podesty/s6.ts --out $S/podesty/s6-wt > $S/podesty/s6-wt.log 2>&1
pnpm dowod packages/sim/test/castle-stairs.test.ts packages/engine/test/steps-norm.test.ts --files packages/sim/src/content/lublin/terrain.ts --base origin/main --out $S/podesty-dowod849 > $S/podesty-dowod849.log 2>&1
pnpm dowod packages/engine/test/steps-norm.test.ts --files packages/engine/src/renderer/mapcity/steps-flight.ts --base origin/main --out $S/podesty-dowod2276 > $S/podesty-dowod2276.log 2>&1
echo koniec > $S/podesty/dowody.done
