#!/bin/bash
# próba domknięcia: build do osobnego katalogu i 5 kadrów
cd /home/user/SpinalTap/.claude/worktrees/fszyldy
mkdir -p /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/k1
/home/user/bin/seki-heavy timeout 800 pnpm --filter @seki/app exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/dist-k --emptyOutDir > /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/k1-build.log 2>&1 || exit 1
/home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/../zdj.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/dist-k /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/k1 "weather=rain&quality=high&look=full,elewacje" 22 prog,mega,ulica-zach,zach297,plaster /tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/kadry-k.json
