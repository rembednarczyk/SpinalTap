#!/bin/bash
# bieg.sh <katalog> <parametry> <godzina> <kadry>; buduje dist-po i robi najwyżej 6 kadrów
F=/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy
cd /home/user/SpinalTap/.claude/worktrees/fszyldy
[ -n "$BEZ_BUDOWY" ] || pnpm --filter @seki/app exec vite build --outDir $F/dist-po --emptyOutDir || exit 1
timeout 900 node $F/../zdj.mjs $F/dist-po $F/$1 "$2" $3 $4 $F/kadry.json
