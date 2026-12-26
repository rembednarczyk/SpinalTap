W=/tmp/claude-0/s/999399459739/scratchpad/oc-rece3
for l in stanie,chod,bieg,torba,skrzynka,oglskok ranny,kuca,siad,palenie,telefon,kurtki; do for k in po przed; do
/home/user/bin/seki-heavy bash -c "cd $W/$k && timeout 900 node tools/character-preview/src/ocena.ts $W/kadry-$k $l" >> $W/zdj-$k.log 2>&1; echo "rc=$? $l" >> $W/zdj-$k.log
done; done; echo KONIEC > $W/zdj.koniec
