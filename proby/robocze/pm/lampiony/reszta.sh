#!/bin/bash
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd $L
for c in marsz obrot; do /home/user/bin/seki-heavy timeout 900 node film.mjs $L/dist-przed $L/film-przed $c > film-przed-$c.log 2>&1; done
for p in przed po; do /home/user/bin/seki-heavy timeout 600 node koszt.mjs high $p > koszt-high-$p.log 2>&1; done
echo koniec >> reszta.log
