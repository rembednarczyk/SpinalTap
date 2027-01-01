S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2; L=$S/v2-grzezna-seria.log
run() { w=$1; l=$2; shift 2; o=$S/v2-grzezna-out/$w-$l; mkdir -p $o; cd $S/v2-grzezna-$w; env "$@" $H timeout 850 pnpm -s sonda $P --timeout 800 --out $o > $o/log 2>&1; echo "$w $l $?" >> $L; }
dow() { l=$1; shift; cd $S/v2-grzezna-po; timeout 1500 pnpm -s dowod "$@" --base origin/main --out $S/v2-grzezna-out/dowod-$l > $S/v2-grzezna-out/dowod-$l.log 2>&1; echo "dowod $l $?" >> $L; }
while kill -0 31726 2>/dev/null || kill -0 31290 2>/dev/null; do sleep 5; done
T=packages/sim/test; A=packages/sim/src
dow step $T/nav-load-order.test.ts --files $A/systems/ai/nav-raster.ts $A/systems/ai/nav-field.ts $A/systems/ai/chase-detour.ts $A/systems/ai/straight-walk.ts $A/systems/ai/steering.ts $A/systems/ai/deck-landing.ts $A/systems/ai/nav-walls.ts $A/systems/ai/civilian-ai-system.ts $A/world/walk.ts $A/systems/carry-system.ts $A/systems/ladder-system.ts
cd $S/v2-grzezna-po; timeout 1700 pnpm -s mutate $S/v2-g-mut.json --out $S/v2-grzezna-out/mut > $S/v2-grzezna-out/mut.log 2>&1; echo "mut $?" >> $L
P=$S/v-grzezna-mars.ts
run po none11 GZ_SEED=11 GZ_CO=3; run main none11 GZ_SEED=11 GZ_CO=3
run po way V_HER=way GZ_SEED=13 GZ_CO=5; run main way V_HER=way GZ_SEED=13 GZ_CO=5
run po door V_HER=door GZ_SEED=13 GZ_CO=5; run main door V_HER=door GZ_SEED=13 GZ_CO=5
P=$S/v-grzezna-graf.ts; for w in po main po main; do run $w graf A=1; done
P=$S/v-grzezna-tlum.ts; run po tlum A=1
echo KONIEC >> $L
