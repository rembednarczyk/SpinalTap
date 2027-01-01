S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out
while [ ! -f $O/dowod.koniec ]; do sleep 3; done
for m in szpara korek rusza; do for w in v-obch v-obch-b; do cd $S/$w; export V_MODE=$m; [ $m = korek ] && export V_SEEDS=1,5; [ $m = rusza ] && export V_SEEDS=5,11 V_N=2,4,8; /home/user/bin/seki-heavy timeout 800 pnpm -s sonda $O/v-obch-a.ts --no-lock --timeout 780 --out $O/$m-$w > $O/$m-$w.log 2>&1; done; done; echo KONIEC > $O/a.koniec
