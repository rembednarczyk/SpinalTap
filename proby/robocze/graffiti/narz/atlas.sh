#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/graffiti; L=/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz/atlas.log
/home/user/bin/seki-heavy timeout 800 python3 tools/graffiti/graffiti.py > $L 2>&1; echo KONIEC $? >> $L
