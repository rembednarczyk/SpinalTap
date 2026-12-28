S=/tmp/claude-0/s/999399459739/scratchpad; for V in base head; do cd $S/v-rad7-$V; cp $S/v-rad7-eq.test.ts packages/sim/test/zz-v7-eq.test.ts; rm -f $S/v-rad7-eq-$V.out
OUT=$S/v-rad7-eq-$V.out timeout 1500 pnpm exec vitest run packages/sim/test/zz-v7-eq.test.ts > $S/v-rad7-eq-$V.log 2>&1; echo "eq $V rc $?"; done
