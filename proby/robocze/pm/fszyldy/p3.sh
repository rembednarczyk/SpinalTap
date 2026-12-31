#!/bin/bash
# p3.sh <katalog>: buduje dist-po i robi 6 kadrów nocą na high
F=/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy
cd /home/user/SpinalTap/.claude/worktrees/fszyldy
[ -n "$BEZ_BUDOWY" ] || timeout 600 pnpm --filter @seki/app exec vite build --outDir $F/dist-po --emptyOutDir || exit 1
timeout 900 node $F/../zdj.mjs $F/dist-po $F/$1 "${2:-weather=rain&quality=high&look=full,elewacje}" ${4:-22} ${3:-mega,zdobienia,koi,prog,klinika} $F/kadry.json
