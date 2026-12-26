#!/bin/bash
# trzy osobne strony gry, po jednej na wyglad (pamiec)
cd "$(dirname "$0")"
for L in shader dzis preset; do for proba in 1 2 3; do
 node daemon.mjs dist 7480 > ../daemon-g.log 2>&1 & D=$!; sleep 4
 ./run.sh 7481 r1.js > ../r-$L.log 2>&1
 sed "s/LOOK/$L/" r4.js | cat rlib.js - > ../r4-$L.js; ./run.sh 7481 ../r4-$L.js >> ../r-$L.log 2>&1
 kill -9 $D; sleep 2; grep -q '"KONIEC' ../r-$L.log && break
done; done; echo gotowe > ../caly.done
