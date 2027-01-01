#!/bin/bash
# Ostateczny kod: wynik w plikach n-*
cd /tmp/claude-0/s/999399459739/scratchpad/luk2; export RAD=60
until [ -f s6.kod ]; do sleep 2; done
P=-188,152 ZIARNA=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24 ./r.sh pomiar n-cicha24
P="-340,-70;-438,-76;-105,-61;593,392;188,79;224,167;-361,67;456,-153;736,283" ZIARNA=1,2,3,4 ./r.sh pomiar n-miejsca1
P="912,437;872,740;876,642;733,739;-86,300;388,766;340,701;-394,-245" ZIARNA=1,2,3,4 ./r.sh pomiar n-miejsca2
A="a101|-93,325|-93,265|auto|114:101:0;a105|-93,325|-93,265|auto|114:105:0;a130|-93,325|-93,265|auto|114:130:0;a650|-93,325|-93,265|auto|106:650:0;a668|-93,325|-93,265|auto|106:668:0;b88|381,746|381,701|auto|110:88:0;b27|345,708|345,663|auto|110:27:0"
SCENY="$A" ZIARNA=41,43 CZAS=120 ./r.sh zz-v-sceny n-auto2
MAIN=1 SCENY="$A" ZIARNA=41,43 CZAS=120 ./r.sh zz-v-sceny m-auto2
PROB=100 ./r.sh sonda n-sonda100
echo koniec > s7.kod
