#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi1; until grep -q '^kod' /tmp/claude-0/s/999399459739/scratchpad/koi-kol-t1.log; do sleep 2; done
H="/home/user/bin/seki-heavy timeout 900 node zdj-fin.mjs"
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-przed przed 22 "weather=rain&look=full,elewacje&crowd=off&traffic=off" s10
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-przed przed 13 "weather=clear&look=full,elewacje&crowd=off&traffic=off" s10
echo koniec
