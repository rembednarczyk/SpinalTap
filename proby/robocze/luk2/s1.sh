#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/luk2
D="d112|-93,325|-93,265|auto|114:112:0;d120|-93,325|-93,265|auto|114:120:0"
for w in A B C; do WAR=$w SCENY="$D" ZIARNA=41,43,44 CZAS=120 ./r.sh zz-v-sceny d-$w; WAR=$w PARY=106:114,109:110 ZEWN=1 PROB=200 ./r.sh zz-v-zewn z-$w;  done
