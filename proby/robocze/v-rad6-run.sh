# v-rad6-run.sh <base|head> <in...>
S=/tmp/claude-0/s/999399459739/scratchpad; V=$1; shift; cd $S/v-rad6-$V
cp $S/rad6-scene.ts packages/sim/test/zz-rad2-scene.ts
for n in "$@"; do T=zz-v6-$n.test.ts; cp $S/rad2x-run.test.ts packages/sim/test/$T; rm -f $S/v-rad6-$n-$V.out
IN=$S/v-rad6-$n.in OUT=$S/v-rad6-$n-$V.out timeout 2700 pnpm exec vitest run packages/sim/test/$T > $S/v-rad6-$n-$V.log 2>&1; echo "$n $V rc $?"; rm packages/sim/test/$T; done
