S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out; cd $S/v-obch
/home/user/bin/seki-heavy timeout 800 pnpm -s sonda $O/v-obch-d.ts --no-lock --timeout 780 --out $O/wraki2-v-obch > $O/wraki2-v-obch.log 2>&1; echo KONIEC > $O/d2.koniec
