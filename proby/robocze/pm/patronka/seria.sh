#!/bin/bash
# seria.sh <dist> <katalog> <weather> <godzina> <kadry> [dodatkowe parametry]
cd /tmp/claude-0/s/999399459739/scratchpad/pm; /home/user/bin/seki-heavy timeout 900 node zdj.mjs $1 patronka/$2 "weather=$3&look=full,elewacje&crowd=off&traffic=off$6" $4 $5 patronka/kadry.json
