# paczki po 3 arkusze, każda osobno w kolejce
for l in stanie,chod,bieg torba,skrzynka,siad oglskok,ranny,palenie kuca,telefon,kurtki; do for k in po przed; do
 /home/user/bin/seki-heavy bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/$k && timeout 900 node tools/character-preview/src/ocena.ts /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/kadry-$k $l" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/zdj-$k.log 2>&1; echo "rc=$? $l" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece2/zdj-$k.log
done; done
