#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie
./mierz.sh /home/user/SpinalTap/.claude/worktrees/radiowoz po3 calls:2 new:2 
rm -f r2/po3-*; ./zycie.sh /home/user/SpinalTap/.claude/worktrees/radiowoz po3
./mierz.sh /home/user/SpinalTap/.claude/worktrees/radiowoz po3 put:2 turn:2 stay:2 traf:2 slow:1 kap:1
