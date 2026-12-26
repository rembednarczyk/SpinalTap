#!/bin/bash
N=$1; P=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm; cd $P
until [ -f p3b3/seria1.done ]; do sleep 2; done
H="/home/user/bin/seki-heavy timeout 900"; L='look=full,elewacje'; K=p3b3/kadry.json
$H bash p3b3/buduj.sh $N > p3b3/r$N.log 2>&1
$H node p3b3/migot.mjs p3b3/dist-r$N p3b3/mig$N > p3b3/mig$N.log 2>&1
$H bash -c "node zdj.mjs p3b3/dist-r$N p3b3/dz$N 'weather=clear&$L' 13 mega,bliski $K; node zdj.mjs p3b2/dist-r5 p3b3/dzprzed 'weather=clear&$L' 13 mega $K; node zdj.mjs p3b3/dist-r$N p3b3/tel$N 'weather=rain&quality=low&$L' 22 mega,prog $K; node zdj.mjs p3b2/dist-r5 p3b3/telprzed 'weather=rain&quality=low&$L' 22 mega $K" > p3b3/dz$N.log 2>&1
$H bash -c "node zdj.mjs p3b2/dist-r5 p3b3/zero-a 'weather=clear' 22 mega,prog $K; node zdj.mjs p3b3/dist-r$N p3b3/zero-b 'weather=clear' 22 mega,prog $K" > p3b3/zero$N.log 2>&1
echo KONIEC > p3b3/seria2-$N.done
