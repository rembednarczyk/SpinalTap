S=/tmp/claude-0/s/999399459739/scratchpad
while ! grep -q KONIEC-NEXT $S/v-kop6-next.log; do sleep 3; done
/home/user/bin/seki-heavy bash $S/v-kop6-sim.sh baza
echo KONIEC-NEXT2
