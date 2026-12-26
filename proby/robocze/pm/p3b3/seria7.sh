#!/bin/bash
N=$1; cd /tmp/claude-0/s/999399459739/scratchpad/pm
H="/home/user/bin/seki-heavy timeout 900"; L='look=full,elewacje'; K=p3b3/kadry2.json
$H bash -c "node zdj.mjs p3b3/dist-r$N p3b3/dz$N 'weather=clear&$L' 13 mega,bliski,maszt $K; node zdj.mjs p3b3/dist-r$N p3b3/tel$N 'weather=rain&quality=low&$L' 22 mega,prog $K" > p3b3/dz$N.log 2>&1
$H node zdj.mjs p3b3/dist-r$N p3b3/r$N "weather=rain&$L" 22 maszt,kosc $K > p3b3/rb$N.log 2>&1
echo KONIEC > p3b3/seria7-$N.done
