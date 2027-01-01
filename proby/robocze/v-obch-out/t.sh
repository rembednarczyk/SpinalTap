S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_MODE=szpara; O=$S/v-obch-out
for w in v-obch v-obch-b; do cd $S/$w; /home/user/bin/seki-heavy timeout 300 pnpm -s sonda $O/v-obch-t.ts --no-lock --timeout 280 --out $O/slad-$w > $O/slad-$w.log 2>&1; done; echo KONIEC > $O/t.koniec
