#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-dom
a() { ./bieg.sh $1 losttraf traf 10800 0/1 'traf 82 996 908 290'; for h in 0 1 -1 -3; do V_DH=$h ./bieg.sh $1 lc$h calls 7200 0/1 'calls 74 143 2417;calls 27 186 2417'; done; }
b() { ./bieg.sh $1 stay stay 5400 0/1; }
c() { V_NEW=1 ./bieg.sh $1 new calls 5400 0/1; }
export -f a b c
for x in a b c; do /home/user/bin/seki-heavy timeout 880 bash -c "$x po & $x przed & wait"; done
echo KONIEC >> gotowe
