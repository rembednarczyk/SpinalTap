P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/pm; : > $P/s6.log
z() { /home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/dist-po $P/zdj4/$1 "$2" 13 $3 $P/kadry5.json >> $P/s6.log 2>&1; echo "$1 $3 rc=$?" >> $P/s6.log; }
z po "$1" zdobienia,prog,sc3
z s0 "$1&sciany=0" zdobienia
python3 $P/ark4.py >> $P/s6.log; echo KONIEC >> $P/s6.log
