S=/tmp/claude-0/s/999399459739/scratchpad; M=$S/pm/mokro; W=/home/user/SpinalTap/.claude/worktrees/mokro
cd $W; rm -f $M/seria5.log
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build --outDir $M/dist-nowy --emptyOutDir > $M/dist-nowy.log 2>&1; echo "build rc=$?" >> $M/seria5.log
[ -f $M/dist-nowy/index.html ] || exit 1
rm -rf $M/dist-po; mv $M/dist-nowy $M/dist-po; mv $M/dist-nowy.log $M/dist-po.log; git rev-parse HEAD > $M/dist-po.sha
/home/user/bin/seki-heavy timeout 800 node $S/pm/zdj.mjs $M/dist-po $M/zdj2/po-low "crowd=off&traffic=off&quality=low&weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin,zach,o0 $M/kadry2.json > $M/zdj2-po-low.log 2>&1; echo "low rc=$?" >> $M/seria5.log
/home/user/bin/seki-heavy timeout 1200 node $M/koszt.mjs low > $M/koszt2-low.log 2>&1; echo "koszt low rc=$?" >> $M/seria5.log
/home/user/bin/seki-heavy timeout 1200 node $M/koszt.mjs high > $M/koszt2-high.log 2>&1; echo "koszt high rc=$?" >> $M/seria5.log
echo KONIEC >> $M/seria5.log
