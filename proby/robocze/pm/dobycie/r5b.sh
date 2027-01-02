#!/bin/bash
# r4b.sh <strona> <worktree|-> <wyj> <shots.json> [nazwy]: build (gdy worktree) i ślady
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; H=/home/user/bin/seki-heavy; cd $D
[ "$2" = - ] || $H timeout 600 node narz5.mjs build $2 $D/$1 || exit 1
$H timeout 800 node narz5.mjs shoot $D/$1 $W $4 $D/$3 ${@:5}
