#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start
for p in 1 2; do for w in przed po; do
KADRY=1 /home/user/bin/seki-heavy timeout 400 node pomiar-v.mjs . "$w$p=$PWD/$w/packages/app/dist" >> pary.log 2>&1
done; done
echo koniec >> pary.log
