R=/tmp/claude-0/s/999399459739/scratchpad/rondo; W=/home/user/SpinalTap/.claude/worktrees/rondo; S=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16; S2=17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36
H=/home/user/bin/seki-heavy
TOG=E $H bash $R/slad.sh $W r2/war-E $S; echo ok > $R/r2/war-E.done
$H bash $R/slad.sh $W r2/slad2-k $S2; echo ok > $R/r2/slad2-k.done
$H bash $R/slad.sh $R/main r2/slad2-m $S2; echo ok > $R/r2/slad2-m.done
TOG=F $H bash $R/slad.sh $W r2/war-F $S; echo ok > $R/r2/war-F.done
