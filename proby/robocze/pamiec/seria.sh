#!/bin/bash
# seria.sh <dist> <etykieta> <tryb> <nr> [look]
cd /tmp/claude-0/s/999399459739/scratchpad/pamiec
/home/user/bin/seki-heavy timeout 700 node miara.mjs $1 w/$2-$3-$4 "$5" $3 60 > w/$2-$3-$4.log 2>&1
