#!/bin/bash
# runda 4: build, migawka, noc, dzień, migotanie; każde wejście osobno
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; H=/home/user/bin/seki-heavy; W=/home/user/SpinalTap/.claude/worktrees/glebia
cd $W
$H bash -c "pnpm build > $P/build-r4x.log 2>&1 && rm -rf $P/dist-r4 && cp -r packages/app/dist $P/dist-r4 && git rev-parse HEAD > $P/dist-r4.sha && E2E_PORT=4391 timeout 700 pnpm exec playwright test e2e/npr-perf.spec.ts -g 'superstructures of 2077' --update-snapshots=all; rm -rf packages/app/dist" > $P/snap4.log 2>&1
cd $P/..; mkdir -p p3b2/{po4,dz4,mig4}
N='weather=rain&look=full,elewacje'
$H timeout 900 node zdj.mjs p3b2/dist-r4 p3b2/po4 "$N" 22 prog,mega,gora,dach,polnoc-dach,klin p3b2/k4.json > $P/po4.log 2>&1
$H timeout 900 node zdj.mjs p3b2/dist-r4 p3b2/po4 "$N" 22 dachy,kurt20,kurt50,nawis p3b2/k4.json > $P/po4b.log 2>&1
$H timeout 900 node p3b2/migot.mjs p3b2/dist-r4 p3b2/mig4 > $P/mig4.log 2>&1
$H timeout 900 node zdj.mjs p3b2/dist-r4 p3b2/dz4 'weather=clear&look=full,elewacje' 13 klin,polnoc-dach,kurt20,gora p3b2/k4.json > $P/dz4.log 2>&1
echo KONIEC > $P/r4b.done
