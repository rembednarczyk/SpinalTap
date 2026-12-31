S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; P=tools/animations/src/porownaj
K() { KTO=$2 V=$3 OUT=$S/v-obs2-koszt2-$1.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config $P/vitest.config.ts zz-tlum 2>&1 | grep -E "rror"; echo "$1: $(tail -1 $S/v-obs2-koszt2-$1.txt) | $(uptime | sed 's/.*average/load/')"; }
K autor-bieg ume,kaito,mei,kurosawa,hana,tetsu,kaito,mei 5
K spodnice-bieg ume,sachiko,kiku,setsuko,hana,tetsu,kaito,mei 5
bash $S/v-obs2-film2.sh > $S/v-obs2-film2.log 2>&1
echo KONIEC6
