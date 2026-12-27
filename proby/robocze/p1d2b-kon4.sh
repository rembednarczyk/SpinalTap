S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; P=$S/pm/p1d2b; : > $P/kon4.log
bash p1d2a-buduj.sh /home/user/SpinalTap/.claude/worktrees/mgla $P/dist-po; tail -1 $P/dist-po.log >> $P/kon4.log
Z() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-$1 $P/$1/$2 "$3" $4 $5 $S/p1d2b-kadry.json >> $P/$1/log.txt 2>&1; echo "$1 $2 rc=$?" >> $P/kon4.log; }
Z po full "weather=rain&look=full" 22 zdobienia,mega,prog,dachy,para
Z po farba "weather=rain&look=full,farba" 22 zdobienia,mega
Z po full "weather=clear&look=full" 13 mega
Z po low "weather=rain&look=full&quality=low" 22 zdobienia,mega,prog
Z po elew "weather=rain&look=full,elewacje" 22 zdobienia,mega
Z przed bez "weather=rain" 22 zdobienia,mega
Z po bez "weather=rain" 22 zdobienia,mega
/home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs pm/p1d2b/dist-po pm/p1d2b/ruch/skok skok > pm/p1d2b/ruch/skok.log 2>&1; echo "skok rc=$?" >> $P/kon4.log
/home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs pm/p1d2b/dist-po pm/p1d2b/ruch/jazda jazda > pm/p1d2b/ruch/jazda.log 2>&1; echo "jazda rc=$?" >> $P/kon4.log
echo KONIEC4 >> $P/kon4.log
