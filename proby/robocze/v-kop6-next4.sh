S=/tmp/claude-0/s/999399459739/scratchpad
while ! grep -q KONIEC-NEXT3 $S/v-kop6-next3.log; do sleep 2; done
/home/user/bin/seki-heavy bash $S/v-kop6-g.sh
