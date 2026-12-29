#!/bin/bash
# bieg.sh <dist> <etykieta> <tryb> <okna> <nr>: do 3 prób
cd /tmp/claude-0/s/999399459739/scratchpad/klatki
for k in 1 2 3; do
for i in $(seq 1 60); do [ "$(free -m | awk 'NR==2{print $7}')" -gt 5500 ] && break; sleep 10; done
K=w/$2-$3-$4-$5; OKNA=$4 /home/user/bin/seki-heavy timeout 500 node ${SKRYPT:-miara2.mjs} $1 $K "full,elewacje" $3 60 > $K.log 2>&1 && { echo "ok $K"; exit 0; }
echo "próba $k nieudana: $K $(tail -1 $K.log | cut -c1-100)"; sleep 5
done
exit 1
