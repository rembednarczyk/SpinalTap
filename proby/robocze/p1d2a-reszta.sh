#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/pm/p1d2a
until grep -q "elew gotowe" $P/po/log.txt; do sleep 5; done
K=dachy $S/p1d2a-zdj.sh $P/dist-przed $P/przed nocf
$S/p1d2a-zdj.sh $P/dist-przed $P/przed dzienf elew
R() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs $P/$1 $P/$2 "$3" $4 $5 >> $P/reszta.txt 2>&1; echo "$2 rc=$?" >> $P/reszta.txt; }
R dist-przed bez-przed "weather=rain&crowd=off&traffic=off" 22 zdobienia,mega
R dist-po bez-po "weather=rain&crowd=off&traffic=off" 22 zdobienia,mega
R dist-po low "weather=rain&look=full&quality=low" 22 zdobienia,mega
echo KONIEC >> $P/reszta.txt
