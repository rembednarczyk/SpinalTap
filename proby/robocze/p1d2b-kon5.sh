S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; P=$S/pm/p1d2b
until grep -q KONIEC4 $P/kon4.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-przed $P/przed/bez2 "weather=rain" 22 zdobienia,mega >> $P/przed/log.txt 2>&1; echo "bez2 rc=$?" >> $P/kon4.log
