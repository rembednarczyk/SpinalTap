P=/tmp/claude-0/s/999399459739/scratchpad/pm; until grep -q KONIEC $P/p3a3a/fin-seria.log; do sleep 5; done
sed -i 's/dist-finisz &&/dist-finisz \&\&/' /dev/null
rm -f $P/p3a3a/bf.log; bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/fin/bud.sh
cd $P; /home/user/bin/seki-heavy timeout 900 node zdj-p3a3.mjs p3a3a/dist-finisz p3a3a/fin/po "weather=rain&look=full,elewacje&crowd=off&traffic=off" 22 sc3,zdobienia,plb,m0,ramen,koi p3a3a/kadry7.json 2>&1 | grep -v "Driver\|Canvas2D" | cut -c1-300 > $P/p3a3a/fin-seria2.log; echo KONIEC >> $P/p3a3a/fin-seria2.log
