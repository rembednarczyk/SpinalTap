#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/lzejsza/packages/app && timeout 900 pnpm exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-po --emptyOutDir > /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/build-po.log 2>&1 || exit 1
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz && timeout 700 node para.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-przed /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-po /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/para "weather=clear&look=full&crowd=off&traffic=off&models=off" 22 1833 616 rynek,krakowskie,zdobienia,mega,prog,dachy
python3 roz.py /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/para rynek,krakowskie,zdobienia,mega,prog,dachy
