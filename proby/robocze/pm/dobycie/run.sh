#!/bin/bash
# run.sh <shots.json> <out> [names]
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie
cd $D; [ -n "$NOB" ] || timeout 600 node narz.mjs build $W $D/strona-po 2>&1 | grep -v "^    at" | cut -c1-500 | head -20
timeout 800 node narz.mjs shoot ${STR:-$D/strona-po} $W $1 $D/$2 ${@:3}
