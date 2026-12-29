R=/tmp/claude-0/s/999399459739/scratchpad/reka2
while kill -0 $(cat $R/przed.pid) 2>/dev/null; do sleep 3; done
for n in goro; do for w in main po; do cd $R/$w-wt; /home/user/bin/seki-heavy timeout 900 node $R/film.ts $R/$w-wt $R/kl-$w $n > $R/film-$w-$n.log 2>&1; done; done
bash $R/run.sh po $R/po-wt "a b c rs al"
bash $R/run.sh przed $R/main-wt "al"
echo WSZYSTKO
