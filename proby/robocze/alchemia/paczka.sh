#!/bin/bash
# paczka.sh "dist okno nr start" ...: kilka biegów w jednym wejściu do kolejki (do ok. 14 min)
cd /tmp/claude-0/s/999399459739/scratchpad/alchemia
for b in "$@"; do read -r d o n st <<< "$b"; START="$st" OKNA=$o timeout 230 node miara4.mjs dist-$d w/$d-gc-$o-$n "full,elewacje" gc 60 > w/$d-gc-$o-$n.log 2>&1; echo "$d $o $n kod $? $(cut -d' ' -f1 /proc/loadavg)"; done
