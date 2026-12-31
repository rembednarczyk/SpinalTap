#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-dom; H="/home/user/bin/seki-heavy timeout 880 bash -c"
L="p177 180 3.2;p319 120 2.2;p304 240 3.2"
$H "./bieg.sh po lostput put 10800 0/1 '$L' & ./bieg.sh przed lostput put 10800 0/1 '$L' & wait"
$H "./bieg.sh po losttraf traf 10800 0/1 'traf 82 996 908 290' & ./bieg.sh przed losttraf traf 10800 0/1 'traf 82 996 908 290' & wait"
for h in 0 1 -2 -4; do export V_DH=$h; $H "./bieg.sh po lc$h calls 9000 0/1 'calls 74 143 2417;calls 27 186 2417' & ./bieg.sh przed lc$h calls 9000 0/1 'calls 74 143 2417;calls 27 186 2417' & wait"; done; unset V_DH
for p in 0 1; do $H "./bieg.sh po stay$p stay 6000 $p/2 & ./bieg.sh przed stay$p stay 6000 $p/2 & wait"; done
export V_NEW=1; for p in 0 1; do $H "./bieg.sh po new$p calls 6000 $p/2 & ./bieg.sh przed new$p calls 6000 $p/2 & wait"; done
echo KONIEC >> gotowe
