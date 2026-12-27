# v-rad3-par.sh <nazwa>: base i head równolegle, jedno miejsce kolejki
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1
for v in base head; do ( cd $S/v-rad3-$v; cp $S/rad2-scene.ts packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts packages/sim/test/zz-rad2-run.test.ts
 rm -f $S/v-rad3-$N-$v.out; IN=$S/v-rad3-$N.in OUT=$S/v-rad3-$N-$v.out timeout 1500 pnpm exec vitest run packages/sim/test/zz-rad2-run.test.ts > $S/v-rad3-$N-$v.log 2>&1; echo "$N $v rc $?" ) & done; wait
