S=/tmp/claude-0/s/999399459739/scratchpad
for v in base head; do ( cd $S/v-rad4-$v; for n in 5 6 7; do cp $S/v-rad4-hunt$n.test.ts packages/sim/test/zz-hunt.test.ts; rm -f $S/v-rad4-h$n-$v.out
 OUT=$S/v-rad4-h$n-$v.out timeout 400 pnpm exec vitest run packages/sim/test/zz-hunt.test.ts > $S/v-rad4-h$n-$v.log 2>&1; echo "h$n $v rc $?"; done; rm packages/sim/test/zz-* ) & done; wait
