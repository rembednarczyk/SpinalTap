#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/alchemia; while ! grep -q KONIEC seria.log; do sleep 3; done
eval "$(sed -n '/^bieg()/,/done; }$/p' seria.sh)"
for n in 4 5 6; do if [ $((n%2)) = 1 ]; then p="przed po"; else p="po przed"; fi; for d in $p; do bieg $d jazda $n '[150,-300]'; done; done
echo KONIEC2
