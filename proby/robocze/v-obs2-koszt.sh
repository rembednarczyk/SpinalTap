S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; P=tools/animations/src/porownaj
while ! grep -q KONIEC2 $S/v-obs2-plain.log; do sleep 5; done
K() { KTO=$2 V=$3 OUT=$S/v-obs2-koszt-$1.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config $P/vitest.config.ts zz-tlum 2>&1 | grep -E "Tests|rror"; echo "$1:"; cat $S/v-obs2-koszt-$1.txt; }
K autor-chod ume,kaito,mei,kurosawa,hana,tetsu,kaito,mei 1.4
K autor-bieg ume,kaito,mei,kurosawa,hana,tetsu,kaito,mei 5
K spodnice-chod ume,sachiko,kiku,setsuko,hana,tetsu,kaito,mei 1.4
K spodnice-bieg ume,sachiko,kiku,setsuko,hana,tetsu,kaito,mei 5
echo KONIEC3
