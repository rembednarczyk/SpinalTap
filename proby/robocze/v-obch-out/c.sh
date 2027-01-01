S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out
for w in v-obch v-obch-b; do cd $S/$w; /home/user/bin/seki-heavy timeout 400 pnpm -s sonda $O/v-obch-c.ts --no-lock --timeout 380 --out $O/skos-$w > $O/skos-$w.log 2>&1; done; echo KONIEC > $O/c.koniec
