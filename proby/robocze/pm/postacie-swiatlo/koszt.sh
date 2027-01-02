#!/bin/bash
# po serii: pięć par na high i pięć na low, każda osobnym wejściem do kolejki
cd /tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo; while ! grep -q KONIEC-SERII seria.log; do sleep 10; done
while ! grep -q KONIEC-SERII2 seria2.log; do sleep 10; done
for n in 1 2 3 4 5; do for q in high low; do /home/user/bin/seki-heavy timeout 800 node koszt.mjs $q $n; done; done; echo KONIEC-KOSZTU
