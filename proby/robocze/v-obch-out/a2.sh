S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out
while [ ! -f $O/szpara-v-obch-b/v-obch-a.json ]; do sleep 3; done
for w in v-obch v-obch-b; do cd $S/$w; export V_MODE=szpara; /home/user/bin/seki-heavy timeout 800 pnpm -s sonda $O/v-obch-a.ts --no-lock --timeout 780 --out $O/szpara2-$w > $O/szpara2-$w.log 2>&1; done; echo KONIEC > $O/a2.koniec
