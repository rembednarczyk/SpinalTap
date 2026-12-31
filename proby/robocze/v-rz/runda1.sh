#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-rz
export V_LIFE=1 V_STEPS=13200
PUT="p304 0 3.2;p304 180 3.2;p304 240 3.2;p304 300 3.2;p177 240 2.2;putkap 315 2.6"
TURN="turn b obok 0.3 135;turn b staje 1.5 225;turn b staje 0.3 180"
TRAF="traf 118 -304 908 200;traf 118 -304 908 100;traf 118 -304 908 290;traf 27 -177 908 22"
STAY="stay 4 29 1777 40;stay 4 29 311 220;stay 5 30 311 40;stay 5 30 1777 220;stay 8 82 311 40;stay 8 82 311 220"
LIM=860; export LIM
/home/user/bin/seki-heavy timeout 880 bash -c "(./odpal.sh po put put '$PUT'; ./odpal.sh po turn turn '$TURN') & (./odpal.sh po stay stay '$STAY') & wait"
/home/user/bin/seki-heavy timeout 880 bash -c "(./odpal.sh po traf traf '$TRAF') & (./odpal.sh przed stay stay '$STAY') & wait"
/home/user/bin/seki-heavy timeout 880 bash -c "(./odpal.sh przed put put '$PUT'; ./odpal.sh przed turn turn '$TURN') & (./odpal.sh przed traf traf '$TRAF') & wait"
echo KONIEC1 >> gotowe
