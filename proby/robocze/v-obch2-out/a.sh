S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-obch2-out; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
for m in szpara rusza korek; do export V_MODE=$m; unset V_N V_SEEDS; [ $m = korek ] && export V_N=2,4,6,8 V_SEEDS=3; [ $m = rusza ] && export V_N=2,4,6 
for w in h b; do cd $S/w-obch2-$w; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/v-obch2-a.ts --no-lock --timeout 600 --out $O/$m-$w > $O/$m-$w.log 2>&1; done; done; echo KONIEC > $O/a.koniec
