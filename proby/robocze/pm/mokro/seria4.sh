S=/tmp/claude-0/s/999399459739/scratchpad; M=$S/pm/mokro; W=/home/user/SpinalTap/.claude/worktrees/mokro
cd $W; rm -f $M/seria4.log
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build --outDir $M/dist-nowy --emptyOutDir > $M/dist-nowy.log 2>&1; echo "build rc=$?" >> $M/seria4.log
[ -f $M/dist-nowy/index.html ] || exit 1
rm -rf $M/dist-po; mv $M/dist-nowy $M/dist-po; mv $M/dist-nowy.log $M/dist-po.log; git rev-parse HEAD > $M/dist-po.sha
z(){ /home/user/bin/seki-heavy timeout 800 node $S/pm/zdj.mjs $M/dist-po $M/zdj2/$1 "crowd=off&traffic=off&$2" $3 $4 $M/kadry2.json > $M/zdj2-$1.log 2>&1; echo "$1 rc=$? $(date +%T)" >> $M/seria4.log; }
mkdir -p $M/zdj2
z po "weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin,koi,zach
z po-low "quality=low&weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin
z po-dzien "weather=rain&look=full,mokro" 13 zdobienia,prog
z po-mzawka "weather=drizzle&look=full,mokro" 22 mega,prog
z po-oc "weather=rain&look=full,mokro" 22 o0,p20,p32,kr,rynek
z po-medium "quality=medium&weather=rain&look=full,mokro" 22 mega,prog,zdobienia
z po-farba "weather=rain&look=full,mokro,farba" 22 zdobienia,mega
z po-sucho "weather=clear&look=full,mokro" 22 mega,klin
z po-bez "weather=rain&look=full" 22 mega,prog

/home/user/bin/seki-heavy timeout 900 node $M/spacer.mjs $M/dist-po $M/film/po2 "crowd=off&traffic=off&weather=rain&look=full,mokro" > $M/film-po2.log 2>&1; echo "film rc=$?" >> $M/seria4.log
/home/user/bin/seki-heavy timeout 1200 node $M/koszt.mjs low > $M/koszt2-low.log 2>&1; echo "koszt low rc=$?" >> $M/seria4.log
echo KONIEC >> $M/seria4.log
