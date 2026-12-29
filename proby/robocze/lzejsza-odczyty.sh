#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz
for etap in kreska cien-rozmycie; do echo "== $etap"
timeout 420 node odtworz.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/wej rynek,krakowskie,zdobienia,mega "{\"etap\":\"$etap\",\"A\":\"/tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/przed/packages/engine/src\",\"B\":\"/home/user/SpinalTap/.claude/worktrees/lzejsza/packages/engine/src\",\"licz\":true,\"czas\":1}" 2>&1 | grep -v '^ *at ' | cut -c1-900
done
cd /home/user/SpinalTap/.claude/worktrees/lzejsza/packages/app && timeout 400 pnpm exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-po --emptyOutDir > /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/build-po.log 2>&1; echo "build $? $(git rev-parse HEAD)"
