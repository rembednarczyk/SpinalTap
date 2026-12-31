#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rz
while ! grep -q KONIEC1 gotowe 2>/dev/null; do sleep 3; done
export LIM=400 V_FILE=zycie3.ts V_LIFE=1 V_TRG=1 V_STEPS=7200
/home/user/bin/seki-heavy timeout 880 bash -c "(./odpal.sh po put sladput 'p304 0 3.2;p304 300 3.2') & (./odpal.sh po stay sladstay 'stay 4 29 1777 40;stay 5 30 311 40') & wait"
echo KONIEC1b >> gotowe
