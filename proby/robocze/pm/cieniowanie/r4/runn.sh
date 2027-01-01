#!/bin/bash
# runn.sh <log> <scena> <jak> <out> <kadry> [extra]: dist-r4 z podmianą shaderów
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
if ! ss -ltn | grep -q :8792; then (setsid node zywa4.mjs 8792 > r4/zywa4.log 2>&1 & echo $! > r4/zywa4.pid); sleep 2; fi
/home/user/bin/seki-heavy timeout 870 node zl4.mjs $2 $3 $4 $5 "$6" > $1 2>&1; echo KONIEC >> $1
