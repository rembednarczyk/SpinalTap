S=/tmp/claude-0/s/999399459739/scratchpad; for V in base head; do cd $S/v-rad6-$V; cp $S/v-rad6-eq.test.ts packages/sim/test/zz-v6-eq.test.ts; rm -f $S/v-rad6-eq-$V.out
OUT=$S/v-rad6-eq-$V.out timeout 1500 pnpm exec vitest run packages/sim/test/zz-v6-eq.test.ts > $S/v-rad6-eq-$V.log 2>&1; echo "eq $V rc $?"; rm packages/sim/test/zz-v6-eq.test.ts; done
