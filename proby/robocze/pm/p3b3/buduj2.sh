#!/bin/bash
# buduj2.sh <nr>: build i migotanie w jednym wejściu do kolejki (ok. 4 min)
P=/tmp/claude-0/s/999399459739/scratchpad/pm
cd /home/user/SpinalTap/.claude/worktrees/lampiony && pnpm build > $P/p3b3/build-r$1.log 2>&1 || exit 1
git rev-parse HEAD > $P/p3b3/dist-r$1.sha; rm -rf $P/p3b3/dist-r$1; mv packages/app/dist $P/p3b3/dist-r$1
cd $P && timeout 600 node p3b3/migot.mjs p3b3/dist-r$1 p3b3/mig$1 > p3b3/mig$1.log 2>&1
