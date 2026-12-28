cd /tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c
H="/home/user/bin/seki-heavy timeout 600"
./seria.sh po full,postacie 22 koi-przod,koi-bok,klin-przod,klin-bok,ramen-przod,ramen-bok k3.json
./seria.sh low-po full,postacie 22 koi-przod,klin-bok k3.json rain "&quality=low"
$H node ludzie.mjs full,postacie po ludzie
./seria.sh po full,postacie 22 koi-tyl,klin-tyl,ramen-tyl,koi3-tyl,koi3-przod,koi-15 k3.json
./seria.sh po full,postacie 22 bez,twarz-koi,twarz-klin k3.json
./seria.sh po full,postacie 13 koi-przod,klin-bok k3.json clear
$H node ludzie.mjs full,postacie film film
echo KONIEC
