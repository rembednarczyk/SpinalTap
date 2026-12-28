P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; W=/home/user/SpinalTap/.claude/worktrees/malunek; cd $W
/home/user/bin/seki-heavy timeout 560 pnpm build > $P/build5.log 2>&1; r=$?; echo build rc=$r; [ $r = 0 ] && rm -rf $P/dist-nowy && cp -r $W/packages/app/dist $P/dist-nowy
