#!/bin/bash
# run.sh <log> <dist> <scena> <jak> <out> <kadry> [extra]
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
curl -s -m 2 --noproxy '*' http://127.0.0.1:8792/ >/dev/null 2>&1; if ! ss -ltn | grep -q :8792; then (setsid node zywa4.mjs 8792 > r4/zywa4.log 2>&1 & echo $! > r4/zywa4.pid); sleep 2; fi
DIST=$PWD/$2 /home/user/bin/seki-heavy timeout 870 node zl4.mjs $3 $4 $5 $6 "$7" > $1 2>&1; echo KONIEC >> $1
