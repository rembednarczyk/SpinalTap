#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi1; /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/bud.sh /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz
H="/home/user/bin/seki-heavy timeout 900 node zdj.mjs"
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz fin 22 "weather=rain&look=full,elewacje&crowd=off&traffic=off" ${1:-s10,bruk,a10,k40+karp}
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz fin 13 "weather=clear&look=full,elewacje&crowd=off&traffic=off" ${2:-s10,k40+karp}
echo koniec
