# seria.sh: kolejne wejścia do kolejki, każde jedna przeglądarka
S=/tmp/claude-0/s/999399459739/scratchpad; M=$S/pm/mokro
z(){ /home/user/bin/seki-heavy timeout 800 node $S/pm/zdj.mjs $M/dist-$1 $M/zdj/$2 "crowd=off&traffic=off&$3" $4 $5 $M/kadry.json > $M/zdj-$2-$4.log 2>&1; echo "$2 $4 rc=$? $(date +%T)" >> $M/seria3.log; }
z po po "weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin,koi,zach
z po po-dzien "weather=rain&look=full,mokro" 13 zdobienia,mega,prog
z po po-mzawka "weather=drizzle&look=full,mokro" 22 zdobienia,mega,prog
z po po-low "quality=low&weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin
z po po-medium "quality=medium&weather=rain&look=full,mokro" 22 zdobienia,mega,prog
z po po-farba "weather=rain&look=full,mokro,farba" 22 zdobienia,mega
z po po-sucho "weather=clear&look=full,mokro" 22 mega,klin
z po po-bez "weather=rain&look=full" 22 mega,prog
z przed przed-bez "weather=rain&look=full" 22 mega,prog
/home/user/bin/seki-heavy timeout 900 node $M/spacer.mjs $M/dist-po $M/film/po "crowd=off&traffic=off&weather=rain&look=full,mokro" > $M/film-po.log 2>&1; echo "film rc=$?" >> $M/seria3.log
for q in low high medium; do /home/user/bin/seki-heavy timeout 1200 node $M/koszt.mjs $q > $M/koszt-$q.log 2>&1; echo "koszt $q rc=$? $(date +%T)" >> $M/seria3.log; done
echo KONIEC >> $M/seria3.log
