#!/bin/bash
# wariant.sh: koi z 0,048 (dist-po) i z 0,041 (dist-041), po dwa kadry
F=/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy
cd /home/user/SpinalTap/.claude/worktrees/fszyldy
P="weather=rain&quality=high&look=full,elewacje"
timeout 400 node $F/../zdj.mjs $F/dist-po $F/k048 "$P" 22 koi,ulica-wsch $F/kadry.json
timeout 600 pnpm --filter @seki/app exec vite build --outDir $F/dist-041 --emptyOutDir || exit 1
timeout 400 node $F/../zdj.mjs $F/dist-041 $F/k041 "$P" 22 koi,ulica-wsch $F/kadry.json
