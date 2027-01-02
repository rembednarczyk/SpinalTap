cd /tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
for w in po przed; do bash start.sh
 for k in kaito-l-20 mei-l-20 hana-p-20; do ./z.sh "{\"dist\":\"$PWD/dist-$w\",\"out\":\"$PWD/$w\",\"q\":\"high\",\"nazwa\":\"slonce-A\",\"lista\":\"\",\"film\":{\"kto\":\"$k\",\"n\":30,\"dt\":100}}"; done; done
bash start.sh
for w in po przed; do ./z.sh "{\"dist\":\"$PWD/dist-$w\",\"out\":\"$PWD/$w\",\"q\":\"low\",\"nazwa\":\"slonce-A\",\"lista\":\"kaito-p-20+hana-p-30+mei-t-20\"}"; done
curl -s --data-binary stop http://127.0.0.1:8791/
echo KONIEC
