S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v5-okna3-wt
SONDA_OUT=$S/v5-okna3-push-po.txt timeout 900 pnpm exec vitest run packages/sim/test/v5-okna3-push.test.ts > $S/v5-okna3-push-po.log 2>&1
B=$(git merge-base HEAD origin/main); git checkout -q $B -- packages/sim/src
SONDA_OUT=$S/v5-okna3-push-przed.txt timeout 900 pnpm exec vitest run packages/sim/test/v5-okna3-push.test.ts > $S/v5-okna3-push-przed.log 2>&1
git checkout -q HEAD -- packages/sim/src; echo koniec >> $S/v5-okna3-push-przed.log
