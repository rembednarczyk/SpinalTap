#!/bin/bash
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd $L; rm -rf dist-po; cp -r dist-prob dist-po
for n in pochyl noc low rano poludnie koi; do ./run.sh $L/k-$n.json $L/dist-po $L/r3-$n; echo $n >> dom/seria.log; done
/home/user/bin/seki-heavy timeout 900 node migot.mjs $L/dist-po $L/mig-po3 > mig-po3.log 2>&1; echo mig >> dom/seria.log
for c in marsz obrot; do /home/user/bin/seki-heavy timeout 900 node film.mjs $L/dist-po $L/film3 $c > film3-$c.log 2>&1; echo film $c >> dom/seria.log; done
echo koniec >> dom/seria.log
