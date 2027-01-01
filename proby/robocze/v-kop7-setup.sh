S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/ladowanie
cd $W; L=$(find . -maxdepth 3 -name node_modules -not -path './node_modules/*')
for w in HEAD main baza; do for l in $L; do d=$S/v-kop7-$w/$(dirname $l); [ -e $d/node_modules ] || { mkdir -p $d; cp -a $l $d/node_modules 2>/dev/null & }; done; wait; done
