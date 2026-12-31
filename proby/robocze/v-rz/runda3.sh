#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rz
while ! grep -q KONIEC2 gotowe 2>/dev/null; do sleep 3; done
export LIM=860 V_FILE=zycie2.ts V_STEPS=7200
/home/user/bin/seki-heavy timeout 880 bash -c "(V_MY=8101,8203,8307,8411,8513 ./odpal.sh po calls moje) & (V_MY=8101,8203,8307,8411,8513 ./odpal.sh przed calls moje) & wait"
Q="calls 27 186 2503;calls 27 186 2417;calls 30 20 7001"
/home/user/bin/seki-heavy timeout 880 bash -c "(V_LIFE=1 V_TR=15 V_MY=2503 ./odpal.sh po calls tr27 'calls 27 186 2503') & (V_LIFE=1 V_TR=15 V_MY=2503 ./odpal.sh przed calls tr27 'calls 27 186 2503') & wait"
echo KONIEC3 >> gotowe
