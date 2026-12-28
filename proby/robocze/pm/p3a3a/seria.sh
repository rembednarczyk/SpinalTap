P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/pm
z(){ /home/user/bin/seki-heavy timeout 900 node zdj.mjs $1 $P/zdj/$2 "$3&crowd=off&traffic=off" $4 $5 $P/kadry.json > $P/zdj-$2-$4.log 2>&1; echo "$2 $4 rc=$?" >> $P/seria.log; }
L="look=full,elewacje"; po=$P/dist-po; pr=$S/pm/mokro/dist-po
z $po po "weather=rain&$L" 22 zdobienia,prog,dachy
z $po po "weather=rain&$L" 22 mega,sc3,sc50
z $po po "weather=clear&$L" 13 zdobienia,prog,sc3
z $po po-tel "weather=rain&$L&quality=low" 22 zdobienia,prog,sc3
z $po po-farba "weather=rain&$L,farba" 22 zdobienia,prog,sc3
z $pr przed "weather=clear&$L" 13 sc3
z $pr przed-tel "weather=rain&$L&quality=low" 22 zdobienia,prog,sc3
z $pr przed "weather=rain&$L" 22 sc50
echo koniec >> $P/seria.log
