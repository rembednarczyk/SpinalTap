P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/pm; : > $P/s5.log
Q="weather=rain&look=full,elewacje&crowd=off&traffic=off"
z() { mkdir -p $P/zdj4/$2; /home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/$1 $P/zdj4/$2 "$3" $4 $5 $P/kadry5.json >> $P/s5.log 2>&1; echo "$2 $4 $5 rc=$?" >> $P/s5.log; }
z dist-po po "$Q" 22 ostry2
z dist-przed pop "$Q" 22 ostry2
cd /tmp/claude-0/s/999399459739/scratchpad/wizja; /home/user/bin/seki-heavy timeout 600 node shot.mjs pelna-moc zdobienia $P/zdj/wzor-ostry2.png --w 1280 --h 720 --p "kam=318.7,6.7,73.8,323.4,6.5,72.5,55" >> $P/s5.log 2>&1; echo "KONIEC rc=$?" >> $P/s5.log
