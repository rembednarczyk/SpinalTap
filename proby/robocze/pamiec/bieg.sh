#!/bin/bash
# bieg.sh <dist> <etykieta> <tryb> <nr> [look]: do 4 prób, każda czeka na 5 GB wolnej pamięci
cd /tmp/claude-0/s/999399459739/scratchpad/pamiec
for k in 1 2 3 4; do
  for i in $(seq 1 60); do [ "$(free -m | awk 'NR==2{print $7}')" -gt 6000 ] && break; sleep 10; done
  /home/user/bin/seki-heavy timeout 600 node miara.mjs $1 w/$2-$3-$4 "$5" $3 60 > w/$2-$3-$4.log 2>&1 && { echo "ok $2-$3-$4"; exit 0; }
  echo "próba $k nieudana: $2-$3-$4"; sleep 20
done
