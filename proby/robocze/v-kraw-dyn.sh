S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
export V_SEEDS=2101,2203,2311 V_CASES='[[5,20,-15,8],[5,-6,-30,8],[9,20,-15,8],[28,20,-15,8],[30,20,-15,8],[60,20,-15,8],[69,20,-15,8],[82,20,-15,8],[82,-6,-40,8],[105,20,-15,8],[117,20,-15,8],[118,20,-15,8]]'
rm -f $S/v-kraw-dyn-*.txt
for w in v-kraw v-kraw-baza; do cd $S/$w; V_OUT=$S/v-kraw-dyn-$w.txt timeout 800 pnpm exec vitest run packages/sim/test/v-kraw-dyn.test.ts > $S/v-kraw-dyn-$w.log 2>&1 & done; wait; echo koniec > $S/v-kraw-dyn.done
