S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_R=27 V_SEEDS=1 V_LV=3; rm -f $S/obchodzenie/prof.koniec
for w in $*; do cd $S/obchodzenie/$w; o=$S/obchodzenie/prof-$w; mkdir -p $o; /home/user/bin/seki-heavy timeout 400 pnpm -s sonda $S/obchodzenie/obch-prof.ts --no-lock --timeout 380 --out $o > $o/log 2>&1; done; echo K > $S/obchodzenie/prof.koniec
