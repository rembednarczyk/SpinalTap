S=/tmp/claude-0/s/999399459739/scratchpad
for v in prev head; do ( cd $S/v-rad4-$v; cp $S/v-rad4-scene.ts packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts packages/sim/test/zz-rad2-run.test.ts
 rm -f $S/v-rad4-s-$v.out; IN=$S/v-rad4-s.in OUT=$S/v-rad4-s-$v.out timeout 850 pnpm exec vitest run packages/sim/test/zz-rad2-run.test.ts > $S/v-rad4-s-$v.log 2>&1; echo "s $v rc $?"; rm packages/sim/test/zz-* ) & done; wait
