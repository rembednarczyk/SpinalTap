S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; P=$S/pm/p1d2b
until grep -q KONIEC $P/foto.log; do sleep 5; done
bash p1d2a-buduj.sh /home/user/SpinalTap/.claude/worktrees/mgla $P/dist-po
Z() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-$1 $P/$1/$2 "$3" $4 $5 $S/p1d2b-kadry.json >> $P/$1/log.txt 2>&1; echo "$1 $2 rc=$?" >> $P/kon.log; }
Z po elew "weather=rain&look=full,elewacje" 22 zdobienia
Z po full "weather=rain&look=full" 22 zdobienia,mega,prog,dachy,para
Z po low "weather=rain&look=full&quality=low" 22 zdobienia,mega,prog
for k in skok jazda; do /home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs pm/p1d2b/dist-po pm/p1d2b/ruch/$k $k > pm/p1d2b/ruch/$k.log 2>&1; echo "$k rc=$?" >> $P/kon.log; done
echo KONIEC >> $P/kon.log
