#!/bin/bash
# runda.sh <nr> <kadry>: build, dist-r<nr>, zdjęcia nocą w deszczu
cd /home/user/SpinalTap/.claude/worktrees/glebia
/home/user/bin/seki-heavy bash -c "pnpm build > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/p3b2/build-r$1.log 2>&1 && rm -rf /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/p3b2/dist-r$1 && mv packages/app/dist /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/p3b2/dist-r$1 && cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm && timeout 900 node zdj.mjs p3b2/dist-r$1 p3b2/r$1 'weather=rain&look=full,elewacje' 22 $2 p3b2/kadry.json" > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/p3b2/zdj-r$1.log 2>&1
