R=/tmp/claude-0/s/999399459739/scratchpad/rondo; W=/home/user/SpinalTap/.claude/worktrees/rondo; H=/home/user/bin/seki-heavy
for p in "a $(seq -s, 37 56)" "b $(seq -s, 57 76)"; do set -- $p
$H bash $R/slad.sh $W r2/slad3$1-k $2; echo ok > $R/r2/slad3$1-k.done
$H bash $R/slad.sh $R/main r2/slad3$1-m $2; echo ok > $R/r2/slad3$1-m.done; done; echo ok > $R/r2/slad3.done
