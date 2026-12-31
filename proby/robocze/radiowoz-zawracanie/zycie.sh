#!/bin/bash
# zycie.sh <worktree> <etykieta>: pełne życie wezwania (220 s) w ustawieniach kontroli
cd /tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie; W=$1 L=$2
export V_LIFE=1 V_STEPS=13200 V_TRG=1
PUT="p304 0 3.2;p304 180 3.2;p304 240 3.2;p304 300 3.2;p177 240 2.2;putkap 315 2.6"
TURN="turn b obok 0.3 135;turn b staje 1.5 225;turn b staje 0.3 180"
TRAF="traf 118 -304 908 200;traf 118 -304 908 100;traf 118 -304 908 290;traf 27 -177 908 22"
STAY="stay 4 29 1777 40;stay 4 29 311 220;stay 5 30 311 40;stay 5 30 1777 220;stay 8 82 311 40;stay 8 82 311 220"
export W L PUT TURN TRAF STAY
/home/user/bin/seki-heavy timeout 880 bash -c '(./odp.sh $W $L zy4.ts put lput "$PUT"; ./odp.sh $W $L zy4.ts turn lturn "$TURN") & (./odp.sh $W $L zy4.ts stay lstay "$STAY") & wait'
/home/user/bin/seki-heavy timeout 880 bash -c '(./odp.sh $W $L zy4.ts traf ltraf "$TRAF")'
echo "KONIEC $L" >> r2/gotowe
