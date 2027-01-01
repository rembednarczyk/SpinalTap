R=/tmp/claude-0/s/999399459739/scratchpad/rondo; for g in $1; do RG=$g MIEJSCA="$2" $R/trzy.sh /home/user/SpinalTap/.claude/worktrees/rondo $3$g ${4:-3,4,5,7,8,11,12}; done
