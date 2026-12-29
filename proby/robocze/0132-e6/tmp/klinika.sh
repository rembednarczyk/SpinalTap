cd /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp
for w in e6 e4 dzis; do d=dist-$w; [ $w = dzis ] && d=../dist-po; /home/user/bin/seki-heavy timeout 600 node klinika.mjs $d $PWD/kl-$w 960x720 > kl-$w.log 2>&1; echo kod $? >> kl-$w.log; done
