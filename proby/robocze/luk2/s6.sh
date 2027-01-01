#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/luk2; rm -f E-*.kod
PARY=61:62,106:114,2:4,16:24,72:73,64:65,31:37 ZEWN=1 PROB=200 ./r.sh zz-v-zewn E-zewn
SCENY="d112|-93,325|-93,265|auto|114:112:0;d120|-93,325|-93,265|auto|114:120:0" ZIARNA=41,43,44 CZAS=120 ./r.sh zz-v-sceny E-auto
P=-93,325 SEKI=-93,265 ZIARNA=1,2,3,4,5,6,7,8,9,10,11,12 ./r.sh pomiar E-luk
echo koniec > s6.kod
