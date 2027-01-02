#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D
/home/user/bin/seki-heavy timeout 400 node narz.mjs shoot $D/strona-po $W film3.json $D/kl-po przerw-drabina przerw-smierc2 && python3 zloz3.py
