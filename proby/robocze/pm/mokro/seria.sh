# seria.sh: kolejne wejścia do kolejki, każde jedna przeglądarka
S=/tmp/claude-0/s/999399459739/scratchpad; M=$S/pm/mokro
z(){ /home/user/bin/seki-heavy timeout 800 node $S/pm/zdj.mjs $M/dist-$1 $M/zdj/$2 "crowd=off&traffic=off&$3" $4 $5 $M/kadry.json > $M/zdj-$2-$4.log 2>&1; echo "$2 $4 rc=$? $(date +%T)" >> $M/seria.log; }
z po po "weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin,koi,zach
z przed przed "weather=rain&look=full" 22 zdobienia,mega,prog,klin,koi,zach
z po po-dzien "weather=rain&look=full,mokro" 13 zdobienia,mega,prog
z przed przed-dzien "weather=rain&look=full" 13 zdobienia,mega,prog
z po po-mzawka "weather=drizzle&look=full,mokro" 22 zdobienia,mega,prog
z przed przed-mzawka "weather=drizzle&look=full" 22 zdobienia,mega,prog
z po po-low "quality=low&weather=rain&look=full,mokro" 22 zdobienia,mega,prog,klin
z przed przed-low "quality=low&weather=rain&look=full" 22 zdobienia,mega,prog,klin
z po po-medium "quality=medium&weather=rain&look=full,mokro" 22 zdobienia,mega,prog
z po po-farba "weather=rain&look=full,mokro,farba" 22 zdobienia,mega
z po po-sucho "weather=clear&look=full,mokro" 22 mega,klin
z przed przed-sucho "weather=clear&look=full" 22 mega,klin
z po po-bez "weather=rain&look=full" 22 mega,prog
echo KONIEC >> $M/seria.log
