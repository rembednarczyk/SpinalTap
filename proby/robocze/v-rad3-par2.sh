S=/tmp/claude-0/s/999399459739/scratchpad; N=$1
for v in base head; do ( cd $S/v-rad3-$v; cp $S/v-rad3-$N.test.ts packages/sim/test/zz-rad3-$N.test.ts; rm -f $S/v-rad3-$N-$v.out
 OUT=$S/v-rad3-$N-$v.out timeout 1200 pnpm exec vitest run packages/sim/test/zz-rad3-$N.test.ts > $S/v-rad3-$N-$v.log 2>&1; echo "$N $v rc $?" ) & done; wait
