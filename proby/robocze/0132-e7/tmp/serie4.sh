W=/tmp/claude-0/s/999399459739/scratchpad/0132-e7
until grep -q KONIEC $W/tmp/serie3.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 node $W/tmp/kadry3.mjs $W/dist-nowe $W/kon-tel telefon; echo "== tel kod $?"
echo KONIEC
