P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/pm; mkdir -p $P/zdj4/pop
/home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/dist-przed $P/zdj4/pop "weather=rain&look=full,elewacje&crowd=off&traffic=off" 22 wprost,ostry,cok,plb,dol3 $P/kadry4.json > $P/s4p.log 2>&1; echo "rc=$?" >> $P/s4p.log
