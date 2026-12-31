S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; P=tools/animations/src/porownaj
while ! grep -q KONIEC6 $S/v-obs2-koszt2.log; do sleep 3; done; rm -f $P/zz-*
K() { git checkout -q $1; cp $S/v-obs2-zz/zz-tlum2.run.ts $P/; KTO=$2 V=$3 OUT=$S/v-obs2-k3.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config $P/vitest.config.ts zz-tlum2 2>&1 | grep -E "rror"; echo "$1 $3: $(tail -1 $S/v-obs2-k3.txt) | $(uptime | sed 's/.*average/load/')"; rm $P/zz-*; }
A=ume,kaito,mei,kurosawa,hana,tetsu,kaito,mei; B=ume,sachiko,kiku,setsuko,hana,tetsu,kaito,mei
K b1c91ab2f $A 1.4; K cf9e87902 $A 1.4; K b1c91ab2f $B 5; K cf9e87902 $B 5
echo KONIEC7
