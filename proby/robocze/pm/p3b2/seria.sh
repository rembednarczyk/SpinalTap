#!/bin/bash
# seria.sh <nr>: build do dist-r<nr>, noc 3 kadry, dzień 3, bez parametru 3, migotanie: osobne wejścia do kolejki
cd /home/user/SpinalTap/.claude/worktrees/glebia
H=/home/user/bin/seki-heavy
$H bash -c "pnpm build > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/build-r$1.log 2>&1 && rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-r$1 && mv packages/app/dist /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-r$1"
cd /tmp/claude-0/s/999399459739/scratchpad/pm
$H timeout 900 node p3b2/migot.mjs p3b2/dist-r$1 p3b2/mig-r$1 > p3b2/mig-r$1.log 2>&1
$H timeout 900 node p3b2/dzien.mjs p3b2/dist-r$1 p3b2/dz-r$1 'weather=clear&look=full,elewacje' 13 gora,dach,polnoc,polnoc-dach,kurt50,mega > p3b2/dz-r$1.log 2>&1
$H timeout 900 node p3b2/dzien.mjs p3b2/dist-r$1 p3b2/bez-r$1 'weather=rain' 22 gora,polnoc,kurt50 > p3b2/bez-r$1.log 2>&1
$H timeout 900 node p3b2/dzien.mjs wspolne/f2a2439/dist p3b2/bez-main 'weather=rain' 22 gora,polnoc,kurt50 > p3b2/bez-main.log 2>&1
$H timeout 900 node p3b2/migot.mjs p3b2/dist-r2 p3b2/mig-r2 > p3b2/mig-r2.log 2>&1
