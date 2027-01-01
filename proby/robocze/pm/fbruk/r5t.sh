#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/fbruk
for i in 1 2 3 4 5 6 7 8; do timeout 620 ./r5.sh "$@" > $1.out 2>&1; grep -q "pamięci" $1.log || break; sleep 10; done; echo KONIEC >> $1.out
