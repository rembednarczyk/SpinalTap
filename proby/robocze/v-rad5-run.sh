#!/bin/bash
# <worktree> <etykieta>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/$1; export VITEST_MAX_WORKERS=2; H="/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run"
V_OUT=$S/v-kap-$2.txt V_KATY=180,190,200,208,216,224,232,240,250 V_ODL=1.6,2,2.4 $H packages/sim/test/v-ona.test.ts -t Kapucynska > $S/v-kap-$2.log 2>&1
for T in high low; do
V_TRAFFIC=$T V_SEEDS=3301,3407 V_CASES='[[5,-6,-30,8],[5,60,-15,8],[9,20,-15,8],[82,20,-15,8],[105,20,-15,8],[60,20,-15,8]]' V_OUT=$S/v-dyn-$2-$T-a.txt $H packages/sim/test/v-dyn.test.ts > $S/v-dyn-$2-$T-a.log 2>&1
V_TRAFFIC=$T V_SEEDS=3301,3407 V_CASES='[[61,30,-15,8],[126,30,-15,8],[23,40,-20,8],[69,40,-15,8],[118,40,-15,8],[27,40,-15,8]]' V_OUT=$S/v-dyn-$2-$T-b.txt $H packages/sim/test/v-dyn.test.ts > $S/v-dyn-$2-$T-b.log 2>&1
done; echo koniec > $S/v-dyn-$2.done
