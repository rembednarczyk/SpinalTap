H="/home/user/bin/seki-heavy timeout 600"
$H node ludzie.mjs full dzis ludzie
./seria.sh dzis full 22 bez,twarz-koi,twarz-klin,koi-15,koi-tyl k2.json
./seria.sh dzis full 13 koi-przod,klin-bok k1.json clear
./seria.sh p4 full,postacie 13 koi-przod,klin-bok k1.json clear
./seria.sh low-dzis full 22 koi-przod,klin-bok k1.json rain "&quality=low"
./seria.sh low-po full,postacie 22 koi-przod,klin-bok k1.json rain "&quality=low"
$H node ludzie.mjs full,postacie film film
echo KONIEC
