P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; W=/home/user/SpinalTap/.claude/worktrees/malunek; cd $W
/home/user/bin/seki-heavy timeout 900 pnpm build > $P/build4.log 2>&1; r=$?; [ $r = 0 ] && cp -r $W/packages/app/dist $P/dist-po && git rev-parse HEAD > $P/dist-po.sha; echo "rc=$r" >> $P/build4.log
