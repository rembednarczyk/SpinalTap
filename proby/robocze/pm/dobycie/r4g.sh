#!/bin/bash
# film rundy 4: 8 ujęć x 3 wersje, 4 ujęcia na przebieg
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; H=/home/user/bin/seki-heavy; cd $D; while [ ! -e r4e.ok ]; do sleep 2; done
for s in ${@:-"po r3 dzis"}; do for g in "oczy-ostrze oczy-palka przerw-cios2 przerw-smierc2" "pistolet-stoi karabin-stoi ostrze-stoi palka-stoi"; do $H timeout 850 node narz4.mjs shoot $D/strona-$s $W film3.json $D/k4-$s $g; done; done
