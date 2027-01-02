#!/bin/bash
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd $L
while ! grep -q koniec dom/seria.log; do sleep 3; done
for n in pochyl noc low rano poludnie koi; do for i in 1 2 3; do grep -q "koniec 0" r3-$n.log && break; ./run.sh $L/k-$n.json $L/dist-po $L/r3-$n; done; echo $n >> dom/seria2.log; done
for c in marsz obrot; do grep -q koniec film3-$c.log || /home/user/bin/seki-heavy timeout 900 node film.mjs $L/dist-po $L/film3 $c > film3-$c.log 2>&1; done
grep -q "mega 2" mig-po3.log || /home/user/bin/seki-heavy timeout 900 node migot.mjs $L/dist-po $L/mig-po3 > mig-po3.log 2>&1
echo koniec >> dom/seria2.log
