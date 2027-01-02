#!/bin/bash
# build i pełna seria „po”
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; W=/home/user/SpinalTap/.claude/worktrees/lampiony; cd $W/packages/app
/home/user/bin/seki-heavy timeout 600 pnpm exec vite build --outDir $L/dist-po --emptyOutDir > $L/build.log 2>&1 || { echo "koniec build" > $L/seria2.log; exit 1; }
git -C $W rev-parse HEAD > $L/dist-po.sha; echo build > $L/seria2.log
for n in pochyl noc low rano poludnie koi; do $L/run.sh $L/k-$n.json $L/dist-po $L/r2-$n; echo $n >> $L/seria2.log; done
cd $L; for c in marsz obrot; do /home/user/bin/seki-heavy timeout 900 node film.mjs $L/dist-po $L/film2 $c > film2-$c.log 2>&1; echo film $c >> $L/seria2.log; done
echo koniec >> $L/seria2.log
