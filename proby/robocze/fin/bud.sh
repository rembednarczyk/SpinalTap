P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; W=/home/user/SpinalTap/.claude/worktrees/malunek; cd $W
/home/user/bin/seki-heavy timeout 560 pnpm build > $P/build-finisz.log 2>&1; r=$?; [ $r = 0 ] && rm -rf $P/dist-finisz && cp -r $W/packages/app/dist $P/dist-finisz && git rev-parse HEAD > $P/dist-finisz.sha; echo "build rc=$r" > $P/bf.log
