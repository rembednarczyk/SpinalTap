S=/tmp/claude-0/s/999399459739/scratchpad; V=$1; shift; cd $S/v-rad7-$V
cp $S/rad6-scene.ts packages/sim/test/zz-rad2-scene.ts
for n in "$@"; do T=zz-v7-$n.test.ts; cp $S/rad2x-run.test.ts packages/sim/test/$T; rm -f $S/v-rad7-$n-$V.out
IN=$S/v-rad7-$n.in OUT=$S/v-rad7-$n-$V.out timeout 2700 pnpm exec vitest run packages/sim/test/$T > $S/v-rad7-$n-$V.log 2>&1; echo "$n $V rc $?"; done
