#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/start3
for p in 1 2; do for w in przed po; do
/home/user/bin/seki-heavy timeout 300 node /tmp/claude-0/s/999399459739/scratchpad/start3/../v-start2/kurtka.mjs . "$w$p=/tmp/claude-0/s/999399459739/scratchpad/start3/$w-h" >> pary.log 2>&1
done; done; echo koniec >> pary.log
