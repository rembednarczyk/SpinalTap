#!/bin/bash
# seria5.sh <nr>: po buduj.sh: migotanie, potem kadry z oceny
N=$1; cd /tmp/claude-0/s/999399459739/scratchpad/pm
until grep -q KONIEC p3b3/r$N.log; do sleep 2; done
H="/home/user/bin/seki-heavy timeout 900"; L='look=full,elewacje'
$H node p3b3/migot.mjs p3b3/dist-r$N p3b3/mig$N > p3b3/mig$N.log 2>&1
$H node zdj.mjs p3b3/dist-r$N p3b3/r$N "weather=rain&$L" 22 hakS,hakN,trzy,dach,powrot p3b3/kadry2.json > p3b3/rb$N.log 2>&1
echo KONIEC > p3b3/seria5-$N.done
