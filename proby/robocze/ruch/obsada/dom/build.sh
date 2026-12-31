#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada
H=$(git rev-parse HEAD); $O/sam.sh timeout 850 pnpm build && rm -rf $O/dist-po && cp -r packages/app/dist $O/dist-po && echo $H > $O/dist-po/SHA.txt && echo GOTOWE $H
