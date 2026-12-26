#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; H=/home/user/bin/seki-heavy; W=/home/user/SpinalTap/.claude/worktrees/glebia
cd $W
$H bash -c "pnpm build > $P/build-r4x.log 2>&1 && rm -rf $P/dist-r4 && cp -r packages/app/dist $P/dist-r4 && git rev-parse HEAD > $P/dist-r4.sha; rm -rf packages/app/dist"
cd $P/..; mkdir -p p3b2/po5
$H timeout 900 node zdj.mjs p3b2/dist-r4 p3b2/po5 'weather=rain&look=full,elewacje' 22 klin,polnoc-dach p3b2/k4.json > $P/po5.log 2>&1
cd $W; VITEST_MAX_WORKERS=2 $H node tools/dowod/src/mutate.ts $P/mut4/90.json --out $P/mut4/out90 > $P/mut4/90.log 2>&1
echo K > $P/r4c.done
