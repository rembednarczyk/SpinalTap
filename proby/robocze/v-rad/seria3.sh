cd /tmp/claude-0/s/999399459739/scratchpad/v-rad; export SRC=zz3.ts
A=""; B=""; for d in 0 45 90 135 180 225 270 315; do for po in 0.3 1.5; do A="$A;turn a staje $po $d"; done; done
export A
/home/user/bin/seki-heavy timeout 850 bash -c './bieg.sh v-rad-fix fix turn 0 "turn b staje 0.3 180;turn b staje 1.5 225$A" & ./bieg.sh v-rad-fix fixp put 0 "p996 0 3.2;p996 60 3.2;p996 120 3.2;p996 180 3.2;p996 240 3.2;p996 300 3.2;p996 240 2.2;p319 120 2.2;p177 180 3.2;p304 240 3.2;p177 240 2.2;p177 300 2.2" & wait'
echo KONIEC3
