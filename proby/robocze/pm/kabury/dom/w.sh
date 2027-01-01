#!/bin/bash
# w.sh <log> <shots,..> <json> [out]
W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; cd $W
[ -z "$NB" ] && { node shoot.mjs build $T $W/dist-strona-po || exit 1; }
/home/user/bin/seki-heavy timeout 900 node sw-dom.mjs $W/dist-strona-po $T shots.json "$2" "$3" $4 > dom/$1.log 2>&1
