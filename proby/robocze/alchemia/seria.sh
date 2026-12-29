#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/alchemia; mkdir -p w
bieg() { # dist okno nr start
  for k in 1 2 3; do START="$4" OKNA=$2 timeout 600 /home/user/bin/seki-heavy timeout 400 node miara4.mjs dist-$1 w/$1-gc-$2-$3 "full,elewacje" gc 60 > w/$1-gc-$2-$3.log 2>&1 && { echo "ok $1 $2 $3"; return; }; echo "proba $k nieudana $1 $2 $3"; sleep 3; done; }
for n in 1 2 3; do if [ $((n%2)) = 1 ]; then p="przed po"; else p="po przed"; fi; for d in $p; do bieg $d jazda $n '[150,-300]'; done; done
for v in 14 25 40 80; do bieg po dojazd$v 1 '[416,-330]'; done; bieg przed dojazd14 1 '[416,-330]'
echo KONIEC
