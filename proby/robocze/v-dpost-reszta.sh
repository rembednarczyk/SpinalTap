#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-dpost-po; export VITEST_MAX_WORKERS=2
rm -f $S/v-dpost-slad2.*; P_TR=$S/v-dpost-slad2.txt P_ID=262576002 P_HOLD=100 P_SEEDS=1,2,3,4,25,26 P_OUT=$S/v-dpost-slad2.jsonl /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/sim/test/zz-v-slad.test.ts > $S/v-dpost-slad2.log 2>&1
rm -f packages/sim/test/zz-*
/home/user/bin/seki-heavy timeout 300 pnpm dowod packages/sim/test/van-posts.test.ts --files packages/sim/src/content/territory-groups.ts --base origin/main --out $S/v-dpost-dowod1 --no-lock > $S/v-dpost-dowod1.log 2>&1
/home/user/bin/seki-heavy timeout 400 pnpm dowod packages/sim/test/van-wedge.test.ts --files packages/sim/src/systems/ai/van-way.ts packages/sim/src/systems/ai/passerby-walk.ts packages/sim/src/world/activity-types.ts --base origin/main --out $S/v-dpost-dowod2 --no-lock > $S/v-dpost-dowod2.log 2>&1
/home/user/bin/seki-heavy timeout 600 pnpm mutate $S/v-dpost-mut.json --out $S/v-dpost-mut > $S/v-dpost-mut.log 2>&1
echo koniec > $S/v-dpost-reszta.stan
