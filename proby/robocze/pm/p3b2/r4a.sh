#!/bin/bash
# r4a.sh <nr> <kadry> [godz] [par]: build do dist-r4 i zdjęcia
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; H=/home/user/bin/seki-heavy
cd /home/user/SpinalTap/.claude/worktrees/glebia
$H bash -c "pnpm build > $P/build-r4x.log 2>&1 && rm -rf $P/dist-r4 && mv packages/app/dist $P/dist-r4" || { echo BUILD PADL; exit 1; }
cd $P/..; mkdir -p p3b2/$1
$H timeout 900 node zdj.mjs p3b2/dist-r4 p3b2/$1 'weather=rain&look=full,elewacje' 22 $2 p3b2/k4.json
echo KONIEC $?
