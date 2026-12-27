# v-rad2-par.sh <nazwa> : base i head równolegle w jednym miejscu kolejki
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1
for v in base head; do ( cd $S/v-rad2-$v; cp $S/rad2-scene.ts packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts packages/sim/test/zz-rad2-run.test.ts; cp $S/v-rad2-eq.test.ts packages/sim/test/zz-rad2-eq.test.ts
 T=zz-rad2-run; [ $N = eq ] && T=zz-rad2-eq
 rm -f $S/v-rad2-$N-$v.out; IN=$S/v-rad2-$N.in OUT=$S/v-rad2-$N-$v.out timeout 1700 pnpm exec vitest run packages/sim/test/$T.test.ts > $S/v-rad2-$N-$v.log 2>&1; echo "$N $v rc $?" ) & done; wait
