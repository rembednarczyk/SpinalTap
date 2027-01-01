S=/tmp/claude-0/s/999399459739/scratchpad
for w in po main; do mkdir -p $S/v2-grzezna-out/$w-klin; cd $S/v2-grzezna-$w; timeout 850 pnpm -s sonda $S/v2-g-klin.ts --timeout 300 --out $S/v2-grzezna-out/$w-klin > $S/v2-grzezna-out/$w-klin/log 2>&1; done
mkdir -p $S/v2-grzezna-out/po-rusza; cd $S/v2-grzezna-po; timeout 850 pnpm -s sonda $S/v2-g-rusza.ts --timeout 300 --out $S/v2-grzezna-out/po-rusza > $S/v2-grzezna-out/po-rusza/log 2>&1
echo KONIEC-KLIN >> $S/v2-grzezna-seria.log
