#!/bin/bash
P=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm; cd $P
until grep -q KONIEC p3b3/build1.log; do sleep 2; done
cp -r /home/user/SpinalTap/.claude/worktrees/lampiony/packages/app/dist p3b3/dist-r1
H="/home/user/bin/seki-heavy timeout 900"
$H node zdj.mjs p3b3/dist-r1 p3b3/r1 'weather=rain&look=full,elewacje' 22 mega,zdobienia,prog,bliski,dachul,dachy p3b3/kadry.json > p3b3/r1.log 2>&1
$H node zdj.mjs p3b2/dist-r5 p3b3/przed 'weather=rain&look=full,elewacje' 22 mega,zdobienia,prog,bliski,dachul,dachy p3b3/kadry.json > p3b3/przed.log 2>&1
echo KONIEC > p3b3/seria1.done
