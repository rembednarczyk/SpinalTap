#!/bin/bash
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; W=/home/user/SpinalTap/.claude/worktrees/lampiony; cd $W/packages/app
while ! grep -q koniec $L/koszt2.log 2>/dev/null; do sleep 5; done
/home/user/bin/seki-heavy timeout 600 pnpm exec vite build --outDir $L/dist-po --emptyOutDir > $L/build.log 2>&1 || { echo "koniec build" > $L/dzien.log; exit 1; }
git -C $W rev-parse HEAD > $L/dist-po.sha
for n in rano poludnie; do $L/run.sh $L/k-$n.json $L/dist-po $L/r2-$n; done; echo koniec > $L/dzien.log
