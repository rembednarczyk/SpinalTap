cd /tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
for w in po przed; do bash start.sh
./z.sh "{\"dist\":\"$PWD/dist-$w\",\"out\":\"$PWD/$w\",\"q\":\"high\",\"nazwa\":\"slonce-D\",\"lista\":\"rzad-50+t1-t-20+kaito-l-50+hana-p-50+ume-p-50\"}"; done
bash start.sh
./z.sh "{\"akt\":\"talk\",\"par\":\"look=full,elewacje\",\"dist\":\"$PWD/dist-przed\",\"out\":\"$PWD/przed-full\",\"q\":\"high\",\"nazwa\":\"cien-D\",\"lista\":\"mori-l-13+mori-p-20+kaito-l-20+ume-p-20+hana-p-30\"}"
curl -s --data-binary stop http://127.0.0.1:8791/
echo KONIEC2
