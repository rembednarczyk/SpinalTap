#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/graffiti; L=/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz/kafle.log
/home/user/bin/seki-heavy timeout 900 pnpm -s osm:props > $L 2>&1; echo KONIEC $? >> $L
