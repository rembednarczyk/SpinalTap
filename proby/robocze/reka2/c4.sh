R=/tmp/claude-0/s/999399459739/scratchpad/reka2
until grep -q WSZYSTKO $R/po.log; do sleep 3; done
for n in goro sabu ume; do for w in main po; do cd $R/$w-wt; rm -rf $R/kl-$w/$n-*; /home/user/bin/seki-heavy timeout 900 node $R/film.ts $R/$w-wt $R/kl-$w $n > $R/film-$w-$n.log 2>&1; done; done
echo FILM > $R/film.done
