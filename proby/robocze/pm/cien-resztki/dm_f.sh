P=/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki; cd $P
bash start.sh; sleep 3
j() { bash z.sh "{\"dist\":\"$P/$1\",\"out\":\"$P/$2\",\"q\":\"$3\",\"akt\":\"talk\",\"nazwa\":\"$4\",\"lista\":\"$5\",\"par\":\"$6\"}"; }
N=mei-t-20+t1-t-30+hana-p-20+hana-p-30; A=kaito-l-20+kaito-v-20+ume-t-20+mei-t-20
for w in "dist-prz k-prz" "dist-po k-po"; do set -- $w
 j $1 $2 high noc-D $N ""; j $1 $2 high slonce-A $A ""; j $1 $2 high slonce-D rzad-50+t1-t-20 ""; j $1 $2 high slonce-C o1-t-30+o3-b-30 ""
done
j dist-po k-po low noc-D hana-p-20+mei-t-20 ""; j dist-po k-po/full high cien-D hana-p-20+t1-t-20+mori-l-13 look=full
echo KONIEC-ZDJEC
