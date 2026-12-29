S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
one() { cd $S/$1; rm -f $S/v5b/slow-$1.txt; V_CROWD=low V_TRAFFIC=low V_CASE='[82,20,-15,8]' V_SEEDS=4409,4517,6101,6203 V_OUT=$S/v5b/slow-$1.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-v5-slow.test.ts > $S/v5b/slow-$1.log 2>&1; V_TRAFFIC=high V_CASE='[82,20,-15,8]' V_SEEDS=4409,4517,6101,6203 V_OUT=$S/v5b/slow-$1.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-v5-slow.test.ts > $S/v5b/slow-$1.log 2>&1; }
one v-rad5b & one v-rad5b-base & wait; echo koniec4 >> $S/v5b/done.txt
