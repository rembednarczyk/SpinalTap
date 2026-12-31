cd /tmp/claude-0/s/999399459739/scratchpad/v-rad; export SRC=zz3.ts; H=/home/user/bin/seki-heavy
$H timeout 800 bash -c './bieg.sh v-rad-przed b-przed turn 3600 "turn b staje 0.3 180;turn b staje 1.5 225" 30 & ./bieg.sh v-rad-po b-po turn 3000 "turn b staje 0.3 180;turn b staje 1.5 225" 30 & wait'
$H timeout 800 bash -c 'V_DH=1 ./bieg.sh v-rad-przed dh1-przed calls 4800 "calls 74 143 2417" & V_DH=-1 ./bieg.sh v-rad-przed dhm-przed calls 4800 "calls 74 143 2417" & wait'
$H timeout 800 bash -c 'V_DH=1 ./bieg.sh v-rad-po dh1-po calls 4800 "calls 74 143 2417" & V_DH=-1 ./bieg.sh v-rad-po dhm-po calls 4800 "calls 74 143 2417" & wait'
for p in 0 1; do $H timeout 860 bash -c "PART=$p/2 ./bieg.sh v-rad-przed s$p-przed vrad 5400 & PART=$p/2 ./bieg.sh v-rad-po s$p-po vrad 5400 & wait"; done
echo KONIEC
