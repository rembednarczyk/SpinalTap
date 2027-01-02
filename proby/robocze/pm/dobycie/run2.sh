#!/bin/bash
# run2.sh <shots.json> <out> [names]; BUD=1 buduje strone-po
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=${WW:-/home/user/SpinalTap/.claude/worktrees/dobycie}; H=/home/user/bin/seki-heavy
cd $D; [ -n "$BUD" ] && { $H timeout 600 node narz.mjs build $W $D/${STR:-strona-po} 2>&1 | grep -v "^    at" | cut -c1-500 | head -20; }
$H timeout 800 node narz.mjs shoot $D/${STR:-strona-po} $W $1 $D/$2 ${@:3}
