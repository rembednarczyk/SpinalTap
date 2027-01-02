S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
run(){ (cd $S/$1 && env $3 V_OUT=$S/$2.json /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/engine/test/v-stroj.test.ts > $S/$2.log 2>&1; echo "$2 rc=$?" >> $S/v-stroj-run.out); }
run v-stroj-wt v-stroj-kark "V_NOARMS=1"
(cd $S/v-stroj-main && sed -i -f ../v-stroj-w.sed tools/animations/test/wiernosc.test.ts && /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run tools/animations/test/wiernosc.test.ts > $S/v-v-stroj-main-wier.log 2>&1)
run v-stroj-wt v-stroj-rece-po "V_WHO=ganger,kaito,mori,hana"
run v-stroj-main v-stroj-rece-przed "V_WHO=ganger,kaito,mori,hana"
run v-stroj-wt v-stroj-rece-po2 "V_WHO=kurosawa,ume,mei,fixer,seki"
run v-stroj-main v-stroj-rece-przed2 "V_WHO=kurosawa,ume,mei,fixer,seki"
run v-stroj-wt v-stroj-rece-kurtka "V_WHO=seki V_JACKET=hebi_jacket"
run v-stroj-main v-stroj-rece-kurtka-przed "V_WHO=seki V_JACKET=hebi_jacket"
echo KONIEC >> $S/v-stroj-run.out
