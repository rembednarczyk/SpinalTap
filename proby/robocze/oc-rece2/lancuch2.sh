H=/home/user/bin/seki-heavy
while kill -0 15257 2>/dev/null; do sleep 2; done
z() { $H bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/$1 && timeout 900 node tools/character-preview/src/ocena.ts /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/kadry-$1 $2" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/zdj-$1.log 2>&1; echo "rc=$? $2" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/zdj-$1.log; }
$H bash /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad.sh po > /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad-po.log 2>&1; echo rc=$? >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad-po.log
z po torba,skrzynka,siad,ranny,telefon
z po oglskok,palenie,kuca,kurtki
$H bash /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad.sh przed > /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad-przed.log 2>&1; echo rc=$? >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad-przed.log
z przed stanie,chod,bieg,torba,skrzynka,siad
z przed oglskok,ranny,palenie,kuca,telefon,kurtki
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/koniec
