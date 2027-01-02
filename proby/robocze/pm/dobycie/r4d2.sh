#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; cd /home/user/SpinalTap/.claude/worktrees/dobycie; s=$(git rev-parse HEAD); [ -z "$(git status --porcelain)" ] || exit 3
/home/user/bin/seki-heavy timeout 800 pnpm --filter ./packages/app exec vite build --outDir $D/dist-po --emptyOutDir > $D/dist4.log 2>&1 || exit 1
echo $s > $D/dist-po.sha; cat $D/dist-po.sha
