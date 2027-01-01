S=/tmp/claude-0/s/999399459739/scratchpad
for i in 1 2; do for w in main po; do cd $S/v2-grzezna-$w; o=$S/v2-grzezna-out/czas-$w-$i; mkdir -p $o; uptime > $o/up; timeout 300 pnpm -s sonda $S/v2-g-czas.ts --timeout 280 --out $o > $o/log 2>&1; done; done; echo KONIEC-CZAS >> $S/v2-grzezna-seria.log
