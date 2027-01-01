S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v2-grzezna-licz; mkdir -p $S/v2-grzezna-out/licz-jam $S/v2-grzezna-out/main-jam
/home/user/bin/seki-heavy timeout 850 pnpm -s sonda $S/v2-g-jam.ts --timeout 800 --out $S/v2-grzezna-out/licz-jam > $S/v2-grzezna-out/licz-jam/log 2>&1
cd $S/v2-grzezna-main; /home/user/bin/seki-heavy timeout 850 pnpm -s sonda $S/v2-g-jam.ts --timeout 800 --out $S/v2-grzezna-out/main-jam > $S/v2-grzezna-out/main-jam/log 2>&1
echo KONIEC-JAM >> $S/v2-grzezna-seria.log
