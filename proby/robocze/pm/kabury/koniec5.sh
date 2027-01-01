W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; cd $T
/home/user/bin/seki-heavy timeout 900 pnpm build > $W/build5.log 2>&1; k=$?; echo "kod $k" >> $W/build5.log; [ $k = 0 ] || exit 1
rm -rf $W/dist-po.nowy; cp -r packages/app/dist $W/dist-po.nowy && rm -rf $W/dist-po && mv $W/dist-po.nowy $W/dist-po && git rev-parse HEAD > $W/dist-po.sha && cp $W/dist-po.sha $W/dist-po/SHA
cd $W; /home/user/bin/seki-heavy timeout 600 node gra3.mjs $W/dist-po shots/g-koniec > gra5.log 2>&1; echo koniec >> gra5.log
./q.sh k5a sekiA sekiB ludzie gang ruch pochyl; NB=1 ./q.sh k5b pm hebi2 lupa2 lupa3; NB=1 QS=?auto ./q.sh k5c wauto; echo koniec >> gra5.log
