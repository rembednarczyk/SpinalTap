#!/bin/bash
# zycie.sh <worktree> <etykieta>: 19 pełnych żyć wezwania (220 s), jak w kontroli #2244
cd /tmp/claude-0/s/999399459739/scratchpad/grzezna; export W=$1 L=$2 V_LIFE=1 V_STEPS=13200
export PUT="p304 0 3.2;p304 180 3.2;p304 240 3.2;p304 300 3.2;p177 240 2.2;putkap 315 2.6"
export TURN="turn b obok 0.3 135;turn b staje 1.5 225;turn b staje 0.3 180"
export TRAF="traf 118 -304 908 200;traf 118 -304 908 100;traf 118 -304 908 290;traf 27 -177 908 22"
export STAY="stay 4 29 1777 40;stay 4 29 311 220;stay 5 30 311 40;stay 5 30 1777 220;stay 8 82 311 40;stay 8 82 311 220"
/home/user/bin/seki-heavy timeout 880 bash -c '(./bieg.sh $W $L put put "$PUT"; ./bieg.sh $W $L turn turn "$TURN") & (./bieg.sh $W $L stay stay "$STAY") & wait'
/home/user/bin/seki-heavy timeout 880 bash -c './bieg.sh $W $L traf traf "$TRAF"'
echo "KONIEC $L" >> out/gotowe
