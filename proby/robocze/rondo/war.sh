R=/tmp/claude-0/s/999399459739/scratchpad/rondo; W=/home/user/SpinalTap/.claude/worktrees/rondo; S=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16
for t in "$@"; do TOG=$t /home/user/bin/seki-heavy bash $R/slad.sh $W r2/war-$t $S; echo ok > $R/r2/war-$t.done; done
