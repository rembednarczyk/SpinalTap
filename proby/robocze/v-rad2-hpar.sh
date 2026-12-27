S=/tmp/claude-0/s/999399459739/scratchpad
for v in base head; do ( cd $S/v-rad2-$v; cp $S/v-rad2-hunt.test.ts packages/sim/test/zz-rad2-hunt.test.ts; rm -f $S/v-rad2-h-$v.out; OUT=$S/v-rad2-h-$v.out timeout 850 pnpm exec vitest run packages/sim/test/zz-rad2-hunt.test.ts > $S/v-rad2-h-$v.log 2>&1; echo "h $v rc $?" ) & done; wait
