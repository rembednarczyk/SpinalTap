S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; P=$S/pm/p1d2b
until grep -q KONIEC2 $P/kon.log; do sleep 5; done
Z() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-$1 $P/$1/$2 "$3" $4 $5 $S/p1d2b-kadry.json >> $P/$1/log.txt 2>&1; echo "$1 $2 rc=$?" >> $P/kon.log; }
Z po farba "weather=rain&look=full,farba" 22 zdobienia,mega
Z po full "weather=clear&look=full" 13 mega
Z przed bez "weather=rain" 22 zdobienia,mega
Z po bez "weather=rain" 22 zdobienia,mega
echo KONIEC3 >> $P/kon.log
