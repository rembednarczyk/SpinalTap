#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; H=/home/user/bin/seki-heavy; cd $D
$H timeout 600 node narz.mjs build $W $D/strona-r3
$H timeout 600 node narz.mjs build /home/user/SpinalTap $D/strona-dzis
$H timeout 800 node narz.mjs shoot $D/strona-r3 $W sl3.json $D/r3a seki- 
$H timeout 800 node narz.mjs shoot $D/strona-r3 $W pr3.json $D/r3b cios2- smierc-ostrze
echo koniec > r4a.ok
