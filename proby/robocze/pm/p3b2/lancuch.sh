#!/bin/bash
# jeden łańcuch: najwyżej jedno miejsce w kolejce naraz
cd /tmp/claude-0/s/999399459739/scratchpad/pm; export VITEST_MAX_WORKERS=2; H=/home/user/bin/seki-heavy; W=/home/user/SpinalTap/.claude/worktrees/glebia
$H timeout 900 node p3b2/dzien.mjs p3b2/dist-r5 p3b2/dz-r5 'weather=clear&look=full,elewacje' 13 gora,dach,polnoc,polnoc-dach,kurt50,mega > p3b2/dz-r5.log 2>&1
$H bash -c "timeout 300 node p3b2/dzien.mjs p3b2/dist-r5 p3b2/bez-r5 'weather=rain' 22 gora,polnoc,kurt50; timeout 300 node p3b2/dzien.mjs wspolne/f2a2439/dist p3b2/bez-main 'weather=rain' 22 gora,polnoc,kurt50; timeout 400 node p3b2/migot.mjs p3b2/dist-r2 p3b2/mig-r2" > p3b2/bez.log 2>&1
cd $W
for i in 2 3 4 5; do $H node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/c$i.json --out /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/out$i > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/c$i.log 2>&1; done
