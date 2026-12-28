P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/pm
/home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/dist-po $P/zdj3/po-tel "weather=rain&look=full,elewacje&quality=low&crowd=off&traffic=off" 22 zdobienia,prog,sc3 $P/kadry3.json > $P/zdj3-tel2.log 2>&1; echo "tel2 rc=$?" >> $P/seria3.log
