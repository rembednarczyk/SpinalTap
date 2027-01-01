#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/luk2; rm -f G-*.kod
SCENY="d112|-93,325|-93,265|auto|114:112:0;d120|-93,325|-93,265|auto|114:120:0" ZIARNA=8,41,43,44 CZAS=120 ./r.sh zz-v-sceny G-auto
PARY=61:62,106:114 ZEWN=1 PROB=200 ./r.sh zz-v-zewn G-zewn
P=-93,325 SEKI=-93,265 ZIARNA=1,2,3,4,5,6,7,8,9,10,11,12 ./r.sh pomiar G-luk
echo koniec > s11.kod
