P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; rm -rf $P/dist-po; bash $P/s4b.sh; cd /tmp/claude-0/s/999399459739/scratchpad/pm
Q="weather=rain&look=full,elewacje&crowd=off&traffic=off"
z() { mkdir -p $P/zdj4/$2; /home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/$1 $P/zdj4/$2 "$3" $4 $5 $P/kadry4.json >> $P/s4.log 2>&1; echo "$2 $4 $5 rc=$?" >> $P/s4.log; }
: > $P/s4.log
z dist-po po "$Q" 22 zdobienia,prog,dachy,mega,sc3,sc50
z dist-po po "$Q" 13 zdobienia,prog,sc3,wprost
z dist-po po "$Q" 22 wprost,ostry,dol3,cok,panel,kanal
z dist-po s0 "$Q&sciany=0" 22 zdobienia,sc3,plb
z dist-po s0 "$Q&sciany=0" 13 zdobienia,sc3
z dist-po tel "$Q&quality=low" 22 zdobienia,sc3
z dist-po po "$Q" 22 czujnik,koip,plb,koi
z dist-po bez "weather=rain&look=full&crowd=off&traffic=off" 22 zdobienia,sc3
z dist-przed bezp "weather=rain&look=full&crowd=off&traffic=off" 22 zdobienia,sc3
z dist-po farba "weather=rain&look=full,elewacje,farba&crowd=off&traffic=off" 22 zdobienia
echo KONIEC >> $P/s4.log
