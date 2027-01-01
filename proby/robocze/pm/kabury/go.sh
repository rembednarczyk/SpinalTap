#!/bin/bash
# go.sh <outdir> <sheet.png> names...
W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; cd $W
o=$1; s=$2; shift 2
node shoot.mjs build $T $W/dist-strona-po || exit 1
/home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot $W/dist-strona-po $T shots.json shots/$o "$@" && python3 -I sheet.py shots/$o $s "$@"
