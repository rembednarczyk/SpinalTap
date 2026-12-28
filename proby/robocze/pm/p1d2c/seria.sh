#!/bin/bash
# seria.sh <katalog> <look> <godz> <kadry> <plik kadrów> [dodatek]
D=/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c; cd $D
/home/user/bin/seki-heavy timeout 900 node ../zdj.mjs $D/dist-prob $D/$1 "weather=${6:-rain}&look=$2&crowd=off&traffic=off$7" $3 $4 $5
