S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
while ! grep -q KONIEC v-fbruk2-seria.log; do sleep 4; done
for v in przed po; do /home/user/bin/seki-heavy timeout 600 node v-fbruk2-w3.mjs $S/v-fbruk2-$v $S/v-fbruk2-k/w3-$v; done; echo KONIEC
