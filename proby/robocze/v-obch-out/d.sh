S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out
for w in v-obch v-obch-b; do cd $S/$w; /home/user/bin/seki-heavy timeout 800 pnpm -s sonda $O/v-obch-d.ts --no-lock --timeout 780 --out $O/wraki-$w > $O/wraki-$w.log 2>&1; done; echo KONIEC > $O/d.koniec
