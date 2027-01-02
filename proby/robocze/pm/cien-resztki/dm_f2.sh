P=/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki; cd $P
j() { bash start.sh; sleep 3; bash z.sh "{\"dist\":\"$P/$1\",\"out\":\"$P/$2\",\"q\":\"$3\",\"akt\":\"talk\",\"nazwa\":\"$4\",\"lista\":\"$5\",\"par\":\"$6\"}"; }
for w in "dist-po k-po" "dist-prz k-prz"; do set -- $w
 j $1 $2 high slonce-A kaito-l-20+kaito-v-20+ume-t-20+mei-t-20 ""; j $1 $2 high slonce-D rzad-50 ""; j $1 $2 high slonce-C o1-t-30+o3-b-30 ""
 [ $2 = k-po ] && j dist-po k-po/full high cien-D hana-p-20+t1-t-20+mori-l-13 look=full
done
curl -s -m 5 --data-binary stop http://127.0.0.1:8791/; echo KONIEC-ZDJEC
