#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start2
for p in 1 2; do for w in przed po; do
KADRY=1 /home/user/bin/seki-heavy timeout 420 node pomiar-v2.mjs . "$w$p=$PWD/$w/packages/app/dist" >> pary.log 2>&1
done; done
echo koniec >> pary.log
