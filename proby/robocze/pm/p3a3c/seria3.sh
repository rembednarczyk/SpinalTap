#!/bin/bash
# seria.sh <dist> <katalog>: noc w deszczu, dzień, pion, telefon; każdy przebieg osobno w kolejce
cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; H="/home/user/bin/seki-heavy timeout 900"; P="crowd=off&traffic=off&look=full,elewacje"
$H node zdj.mjs $1 $2 "weather=rain&$P" 22 zdobienia,portal3,prog,klin-gora,kart,koi kadry2.json
KW=720 KH=1280 $H node zdj.mjs $1 $2 "weather=rain&$P" 22 zdobienia-pion kadry.json
$H node zdj.mjs $1 $2 "weather=clear&$P" 13 zdobienia,portal3 kadry.json
$H node zdj.mjs $1 $2/tel "weather=rain&quality=low&$P" 22 zdobienia,portal3 kadry.json
echo KONIEC
