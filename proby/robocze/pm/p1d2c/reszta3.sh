cd /tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c
H="/home/user/bin/seki-heavy timeout 600"
./seria.sh po3 full,postacie 22 koi-przod,koi-bok,klin-przod,klin-bok,ramen-przod,ramen-bok k4.json
./seria.sh po3 full,postacie 22 ramen-bok2,koi-tyl,klin-tyl,ramen-tyl,klin-5m-przod,ramen-5m-przod k4.json
./seria.sh po3 full,postacie 22 bez,twarz-koi,twarz-klin,gra-koi,koi-15 k4.json
./seria.sh po3 full,postacie 13 klin-bok k4.json clear
$H node ludzie.mjs full,postacie po3 ludzie
./seria.sh low-po3 full,postacie 22 klin-bok k4.json rain "&quality=low"
echo KONIEC
