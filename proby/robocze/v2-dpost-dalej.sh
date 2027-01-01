#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v2-dpost-po
H=/home/user/bin/seki-heavy
$H timeout 300 pnpm dowod packages/sim/test/van-posts.test.ts --files packages/sim/src/content/territory-groups.ts --base origin/main --out $S/v2-dpost-dowod1 --no-lock > $S/v2-dpost-dowod1.log 2>&1
$H timeout 500 pnpm dowod packages/sim/test/van-wedge.test.ts --files packages/sim/src/systems/ai/van-way.ts packages/sim/src/systems/ai/passerby-walk.ts packages/sim/src/systems/ai/crowd-walk.ts packages/sim/src/world/activity-types.ts --base origin/main --out $S/v2-dpost-dowod2 --no-lock > $S/v2-dpost-dowod2.log 2>&1
$H timeout 800 pnpm mutate $S/v2-dpost-mut.json --out $S/v2-dpost-mut > $S/v2-dpost-mut.log 2>&1
echo koniec > $S/v2-dpost-dalej.stan
