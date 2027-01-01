S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_MODE=korek V_SEEDS=5 V_N=1,2; O=$S/v-obch-out; cd $S/v-obch-b
/home/user/bin/seki-heavy timeout 400 pnpm -s sonda $O/v-obch-a.ts --no-lock --timeout 380 --out $O/korek12-v-obch-b > $O/korek12.log 2>&1; echo KONIEC > $O/k.koniec
