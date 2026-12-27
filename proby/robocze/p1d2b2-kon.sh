S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; P=$S/pm/p1d2b; : > $P/kon6.log
bash p1d2a-buduj.sh /home/user/SpinalTap/.claude/worktrees/mgla $P/dist-po; tail -1 $P/dist-po.log >> $P/kon6.log
Z() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-po $P/po2/$1 "$2" $3 $4 $S/p1d2b2-kadry.json >> $P/po2/log.txt 2>&1; echo "$1 rc=$?" >> $P/kon6.log; }
Z full "weather=rain&look=full" 22 zdobienia,mega,prog,dachy,koi,klin
Z farba "weather=rain&look=full,farba" 22 zdobienia,mega
Z full "weather=clear&look=full" 13 mega,zdobienia
Z low "weather=rain&look=full&quality=low" 22 zdobienia,mega,prog
Z elew "weather=rain&look=full,elewacje" 22 zdobienia,mega
/home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs $P/dist-po $P/ruch2/skok skok > $P/ruch2/skok.log 2>&1; echo "skok rc=$?" >> $P/kon6.log
/home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs $P/dist-po $P/ruch2/bieg bieg > $P/ruch2/bieg.log 2>&1; echo "bieg rc=$?" >> $P/kon6.log
echo KONIEC6 >> $P/kon6.log
