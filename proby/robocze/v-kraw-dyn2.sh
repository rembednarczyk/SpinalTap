S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_TRAFFIC=low
export V_SEEDS=2417,2503 V_CASES='[[8,250,190,6],[12,120,70,6],[13,700,640,6],[28,300,240,6],[50,40,90,6],[60,90,130,6],[70,500,440,6],[74,260,200,6],[27,150,90,6],[93,60,20,6],[96,160,120,6],[29,40,80,6],[27,186,70,6],[27,195,70,6],[74,143,90,6],[29,115,60,6]]'
rm -f $S/v-kraw-dyn2-*.txt
for w in v-kraw v-kraw-baza; do cd $S/$w; V_OUT=$S/v-kraw-dyn2-$w.txt timeout 800 pnpm exec vitest run packages/sim/test/v-kraw-dyn.test.ts > $S/v-kraw-dyn2-$w.log 2>&1 & done; wait; echo koniec > $S/v-kraw-dyn2.done
