S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/pm/p1d2b
until grep -q KONIEC6 $P/kon6.log; do sleep 5; done
Z() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/dist-przed $P/przed/full "$1" $2 $3 $S/p1d2b2-kadry.json >> $P/przed/log.txt 2>&1; echo "przed $2 rc=$?" >> $P/kon6.log; }
Z "weather=rain&look=full" 22 klin,koi
Z "weather=clear&look=full" 13 zdobienia
echo KONIEC7 >> $P/kon6.log
