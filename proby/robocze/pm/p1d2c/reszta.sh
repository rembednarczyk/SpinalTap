H="/home/user/bin/seki-heavy timeout 600"
./seria.sh po full,postacie 22 koi-przod,koi-bok,klin-przod,klin-bok,ramen-przod,ramen-bok k1.json
./seria.sh po full,postacie 22 bez,twarz-koi,twarz-klin,koi-15 k2.json
$H node ludzie.mjs full,postacie po ludzie
./seria.sh po full,postacie 13 koi-przod,klin-bok k1.json clear
./seria.sh low-po full,postacie 22 koi-przod,klin-bok k1.json rain "&quality=low"
$H node ludzie.mjs full,postacie film film
echo KONIEC
