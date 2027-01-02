S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
until grep -q KONIEC $S/v-stroj-run.out; do sleep 5; done
run(){ (cd $S/$1 && env $3 V_OUT=$S/$2.json /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/engine/test/v-stroj.test.ts > $S/$2.log 2>&1; echo "$2 rc=$?" >> $S/v-stroj-run.out); }
run v-stroj-wt v-stroj-rece-po "V_WHO=ganger,kaito,mori,hana"
run v-stroj-main v-stroj-rece-przed "V_WHO=ganger,kaito,mori,hana"
echo KONIEC2 >> $S/v-stroj-run.out
