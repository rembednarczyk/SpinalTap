#!/bin/bash
# foto.sh <katalog> <arkusze>   (K_* z otoczenia)
SP=/tmp/claude-0/s/999399459739/scratchpad; W=$SP/rece3-foto
cp -ru /home/user/SpinalTap/.claude/worktrees/rece/packages/engine/src/. $W/packages/engine/src/; cp /home/user/SpinalTap/.claude/worktrees/rece/packages/engine/src/renderer/*.ts $W/packages/engine/src/renderer/; cp /home/user/SpinalTap/.claude/worktrees/rece/packages/engine/src/renderer/clips/*.ts $W/packages/engine/src/renderer/clips/
cd $W; ARKUSZE=${ARK:-$SP/rece3/ark.ts} /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/ocena.ts $SP/rece3/$1 $2 2>&1 | tail -8
