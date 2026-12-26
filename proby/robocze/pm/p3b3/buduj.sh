#!/bin/bash
# buduj.sh <nr>: build, dist-r<nr>, 6 kadrów nocą w deszczu
P=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm
cd /home/user/SpinalTap/.claude/worktrees/lampiony && pnpm build > $P/p3b3/build-r$1.log 2>&1 || exit 1
git rev-parse HEAD > $P/p3b3/dist-r$1.sha; rm -rf $P/p3b3/dist-r$1; mv packages/app/dist $P/p3b3/dist-r$1
cd $P && timeout 600 node zdj.mjs p3b3/dist-r$1 p3b3/r$1 'weather=rain&look=full,elewacje' 22 ${2:-mega,zdobienia,prog,bliski,dachul,dachy} p3b3/kadry.json
