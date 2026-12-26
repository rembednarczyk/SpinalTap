#!/bin/bash
while kill -0 5765 2>/dev/null; do sleep 3; done
export VITEST_MAX_WORKERS=2; H=/home/user/bin/seki-heavy; W=/home/user/SpinalTap/.claude/worktrees/glebia
cd $W
$H bash -c "pnpm build > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/build-po.log 2>&1 && rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-po && cp -r packages/app/dist /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-po && git rev-parse HEAD > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-po.sha && E2E_PORT=4391 timeout 700 pnpm exec playwright test e2e/npr-perf.spec.ts -g 'superstructures of 2077' --update-snapshots=all" > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/snap.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/pm
$H timeout 900 node zdj.mjs p3b2/dist-po p3b2/po 'weather=rain&look=full,elewacje' 22 prog,dachy,mega,gora,dach,polnoc-dach p3b2/kadry.json > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/po.log 2>&1
$H timeout 900 node p3b2/czas.mjs wspolne/f2a2439/dist p3b2/dist-po > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/czas.log 2>&1
cd $W
for i in 2 3 4 5; do $H node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/c$i.json --out /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/out$i > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/c$i.log 2>&1; done
