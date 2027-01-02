#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; V=$S/v-luk2; W=$S/v-luk2-wt; R=$S/v-luk2-rondo; H=/home/user/bin/seki-heavy; export VITEST_MAX_WORKERS=2
until [ -f $V/wszystko.kod ]; do sleep 2; done
cd $W; $H timeout 600 pnpm exec vitest run packages/sim/test/traffic-golden.test.ts packages/sim/test/traffic-narrows.test.ts packages/sim/test/traffic-narrows-drive.test.ts > $V/zlote.log 2>&1; echo $? > $V/zlote.kod
$V/seria.sh $R D
cd $R; $H timeout 800 pnpm exec vitest run packages/sim/test/traffic-golden.test.ts packages/sim/test/traffic-narrows.test.ts packages/sim/test/traffic-narrows-drive.test.ts packages/sim/test/traffic-rounds.test.ts packages/sim/test/traffic-round-drive.test.ts packages/sim/test/traffic-junction-meets.test.ts packages/sim/test/traffic-landing-behind.test.ts > $V/rondo-testy.log 2>&1; echo $? > $V/rondo-testy.kod
cd $W; timeout 880 pnpm dowod packages/sim/test/traffic-narrows-drive.test.ts --files packages/sim/src/systems/traffic-narrows.ts packages/sim/src/systems/traffic-yield.ts packages/sim/src/systems/traffic-body-stretches.ts --base origin/main --out $V/dowod > $V/dowod.log 2>&1; echo $? > $V/dowod.kod
timeout 880 pnpm mutate $V/mut.json --out $V/mut > $V/mut.log 2>&1; echo $? > $V/mut.kod
echo koniec > $V/reszta.kod
