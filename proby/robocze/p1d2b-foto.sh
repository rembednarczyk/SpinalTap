S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/pm/p1d2b
Z() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-$1 $P/$1/$2 "$3" $4 $5 $S/p1d2b-kadry.json >> $P/$1/log.txt 2>&1; echo "$1 $2 rc=$?" >> $P/foto.log; }
mkdir -p $P/po $P/przed
Z po full "weather=rain&look=full" 22 zdobienia,mega,prog,dachy,para
Z przed full "weather=rain&look=full" 22 zdobienia,mega,prog,dachy,para
Z po elew "weather=rain&look=full,elewacje" 22 zdobienia,mega
Z przed elew "weather=rain&look=full,elewacje" 22 zdobienia,mega
Z po low "weather=rain&look=full&quality=low" 22 zdobienia,mega,prog
Z przed low "weather=rain&look=full&quality=low" 22 zdobienia,mega,prog
Z przed farba "weather=rain&look=full,farba" 22 zdobienia,mega
Z przed full "weather=clear&look=full" 13 mega
echo KONIEC >> $P/foto.log
