#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz
for etap in kreska cien-rozmycie; do for k in rynek krakowskie; do
[ -d /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/wejhd/$k ] || timeout 300 node grab.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-przed /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/wejhd "weather=rain&look=full&crowd=off&traffic=off&models=off" 22 1920 1080 kadry.json $k 2>&1 | cut -c1-300 | head -8
echo "== $etap $k"
timeout 230 node odtworz.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/wejhd $k "{\"etap\":\"$etap\",\"A\":\"/tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/przed/packages/engine/src\",\"B\":\"/home/user/SpinalTap/.claude/worktrees/lzejsza/packages/engine/src\",\"licz\":true,\"czas\":1}" 2>&1 | grep -v '^ *at ' | cut -c1-900 | head -20
done; done
