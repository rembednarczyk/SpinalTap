W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; cd $T
/home/user/bin/seki-heavy timeout 900 pnpm build > $W/build4.log 2>&1; k=$?; echo "kod $k" >> $W/build4.log; [ $k = 0 ] || exit 1
rm -rf $W/dist-po.nowy; cp -r packages/app/dist $W/dist-po.nowy && rm -rf $W/dist-po && mv $W/dist-po.nowy $W/dist-po && git rev-parse HEAD > $W/dist-po.sha && cp $W/dist-po.sha $W/dist-po/SHA
cd $W; mv shots/g-po shots/g-po-2f41; /home/user/bin/seki-heavy timeout 600 node gra3.mjs $W/dist-po shots/g-po > gra4.log 2>&1; echo koniec >> gra4.log
./q.sh k4a pochyl pm hebi2 gang ludzie; echo koniec >> gra4.log
