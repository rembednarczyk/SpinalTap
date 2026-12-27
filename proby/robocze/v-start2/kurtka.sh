#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start2
for p in "przed 0" "po 0" "po 0" "przed 0" "po 1000" "przed 1000"; do set -- $p
KURTKA=$2 /home/user/bin/seki-heavy timeout 300 node kurtka.mjs . "$1-k$2=$PWD/$1/packages/app/dist" >> kurtka.log 2>&1
done; echo koniec >> kurtka.log
