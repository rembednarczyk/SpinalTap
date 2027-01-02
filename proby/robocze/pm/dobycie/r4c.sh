#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D
while [ ! -e r4a.ok ]; do sleep 3; done
./r4b.sh strona-r3 $D/src-r3 r3c pr4.json cios smierc
./r4b.sh strona-r3 - r3f fpp4.json
./r4b.sh strona-po $W r4c pr4.json cios smierc
./r4b.sh strona-po - r4f fpp4.json
