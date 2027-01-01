S=/tmp/claude-0/s/999399459739/scratchpad
for w in po main; do mkdir -p $S/v2-grzezna-out/$w-klin2; cd $S/v2-grzezna-$w; timeout 850 pnpm -s sonda $S/v2-g-klin.ts --timeout 300 --out $S/v2-grzezna-out/$w-klin2 > $S/v2-grzezna-out/$w-klin2/log 2>&1; done
for w in licz main; do mkdir -p $S/v2-grzezna-out/$w-jam5; cd $S/v2-grzezna-$w; V_LV=3 V_SEEDS=1 V_R=27,7,118,54,44,24,36 timeout 850 pnpm -s sonda $S/v2-g-jam.ts --timeout 400 --out $S/v2-grzezna-out/$w-jam5 > $S/v2-grzezna-out/$w-jam5/log 2>&1; done
echo KONIEC-K2 >> $S/v2-grzezna-seria.log
