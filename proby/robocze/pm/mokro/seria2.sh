M=/tmp/claude-0/s/999399459739/scratchpad/pm/mokro
until grep -q KONIEC $M/seria.log; do sleep 10; done
for v in "po full,mokro" "przed full"; do set -- $v; /home/user/bin/seki-heavy timeout 900 node $M/spacer.mjs $M/dist-$1 $M/film/$1 "crowd=off&traffic=off&weather=rain&look=$2" > $M/film-$1.log 2>&1; echo "film $1 rc=$? $(date +%T)" >> $M/seria.log; done
for q in low high medium; do /home/user/bin/seki-heavy timeout 900 node $M/koszt.mjs $q > $M/koszt-$q.log 2>&1; echo "koszt $q rc=$? $(date +%T)" >> $M/seria.log; done
echo KONIEC2 >> $M/seria.log
