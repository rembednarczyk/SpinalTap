S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; P=$S/pm/p1d2b
until grep -q KONIEC $P/kon.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-po $P/po/low "weather=rain&look=full&quality=low" 22 zdobienia,mega,prog >> $P/po/log.txt 2>&1; echo "po low2 rc=$?" >> $P/kon.log
/home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs pm/p1d2b/dist-po pm/p1d2b/ruch/skok skok > pm/p1d2b/ruch/skok.log 2>&1; echo "skok2 rc=$?" >> $P/kon.log

echo KONIEC2 >> $P/kon.log
