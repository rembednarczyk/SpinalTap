#!/bin/bash
# proba.sh <tag> [kadry]: budowa i porownanie kafli z petla
cd /home/user/SpinalTap/.claude/worktrees/neony-koszt
/home/user/bin/seki-heavy timeout 400 pnpm --filter @seki/app exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/neony-koszt/dist-po --emptyOutDir > /tmp/claude-0/s/999399459739/scratchpad/neony-koszt/build-$1.log 2>&1 || { echo "build pad" > /tmp/claude-0/s/999399459739/scratchpad/neony-koszt/$1.log; exit 1; }
/home/user/bin/seki-heavy /tmp/claude-0/s/999399459739/scratchpad/neony-koszt/lokalnie.sh $1 high ${2:-mega,rynek} 916x308 ab
