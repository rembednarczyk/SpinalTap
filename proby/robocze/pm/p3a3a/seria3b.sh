P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/pm
until grep -q koniec $P/seria3.log; do sleep 2; done
z(){ /home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/dist-po $P/zdj3/$1 "$2&crowd=off&traffic=off" $3 $4 $P/kadry3.json > $P/zdj3-$1-$3-$5.log 2>&1; echo "$1 $3 $5 rc=$?" >> $P/seria3.log; }
L="look=full,elewacje"
z po "weather=rain&$L" 22 zdobienia,prog,sc3 c
z po "weather=rain&$L" 22 dachy,sc50 d
