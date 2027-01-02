#!/bin/bash
# proba.sh <lista> <out>: build i zdjęcia
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd /home/user/SpinalTap/.claude/worktrees/lampiony/packages/app
/home/user/bin/seki-heavy timeout 600 pnpm exec vite build --outDir $L/dist-prob --emptyOutDir > $L/build.log 2>&1 || { echo "koniec build" > $2.log; exit 1; }
exec $L/run.sh $1 $L/dist-prob $2
