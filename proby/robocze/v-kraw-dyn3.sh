S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_TRAFFIC=low
export V_SEEDS=2609 V_CASES='[[26,265,200,6],[17,439,380,6],[17,661,600,6],[23,151,90,6],[105,235,170,6],[15,319,260,6],[20,73,20,6],[8,397,340,6]]'
rm -f $S/v-kraw-dyn3-*.txt
for w in v-kraw v-kraw-baza; do cd $S/$w; V_OUT=$S/v-kraw-dyn3-$w.txt timeout 800 pnpm exec vitest run packages/sim/test/v-kraw-dyn.test.ts > $S/v-kraw-dyn3-$w.log 2>&1 & done; wait; echo koniec > $S/v-kraw-dyn3.done
