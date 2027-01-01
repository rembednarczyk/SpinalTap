S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-obch2-out; export VITEST_MAX_WORKERS=2
while [ ! -f $O/b.koniec ] || [ ! -f $O/a.koniec ]; do sleep 2; done
export V_MODE=szpara V_SEEDS=23,31,47,59 V_N=2,3,4,5,6,8
cd $S/w-obch2-d; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/v-obch2-n.ts --no-lock --timeout 600 --out $O/n-h > $O/n-h.log 2>&1
cd $S/w-obch2-b; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/v-obch2-n.ts --no-lock --timeout 600 --out $O/n-b > $O/n-b.log 2>&1
echo KONIEC > $O/n.koniec
