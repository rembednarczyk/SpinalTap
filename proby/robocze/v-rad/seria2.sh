cd /tmp/claude-0/s/999399459739/scratchpad/v-rad; export SRC=zz3.ts
until grep -q KONIEC seria.out; do sleep 3; done
/home/user/bin/seki-heavy timeout 850 bash -c './bieg.sh v-rad-fix fix turn 0 "turn b staje 0.3 180;turn b staje 1.5 225;turn a staje 0.3 180;turn a obok 0.3 0;turn a staje 1.5 45;turn a staje 0.3 45" & ./bieg.sh v-rad-fix fixt traf 0 "traf 82 996 908 290" & wait'
echo KONIEC2
