P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/pm
z(){ /home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/dist-po $P/zdj/$1 "$2&crowd=off&traffic=off" $3 $4 $P/kadry2.json > $P/zdj-$1-$3-$5.log 2>&1; echo "$1 $3 $5 rc=$?" >> $P/seria2.log; }
L="look=full,elewacje"; rm -f $P/seria2.log
z po "weather=rain&$L" 22 zdobienia,prog,dachy a
z po "weather=rain&$L" 22 mega,sc3,sc50 b
z po "weather=clear&$L" 13 zdobienia,prog,sc3 a
z po-tel "weather=rain&$L&quality=low" 22 zdobienia,prog,sc3 a
z po-farba "weather=rain&$L,farba" 22 zdobienia,prog,sc3 a
z ruch "weather=clear&$L" 22 m0,m1,m2,koi,czerw,dol3 a
/home/user/bin/seki-heavy timeout 900 node zdj.mjs mokro/dist-po $P/zdj/ruch-przed "weather=clear&$L&crowd=off&traffic=off" 22 m0,m1,m2 $P/kadry2.json > $P/zdj-ruch-przed.log 2>&1
echo koniec >> $P/seria2.log
