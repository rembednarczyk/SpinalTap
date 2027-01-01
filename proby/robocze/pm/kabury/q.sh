#!/bin/bash
# q.sh <katalog> <nazwy...>: buduje stronę, robi kadry z miarą
W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; cd $W; o=$1; shift
[ -z "$NB" ] && { node shoot.mjs build $T $W/dist-strona-po || exit 1; }
MIARA=1 /home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot $W/dist-strona-po $T shots.json shots/$o "$@" > $o.log 2>&1; python3 -I sheet.py shots/$o $o.png "$@"
