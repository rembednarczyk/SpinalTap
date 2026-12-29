#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/klatki; cd $K
while kill -0 26447 2>/dev/null; do sleep 3; done
for t in marsz jazda; do for n in 11 12 13; do
 if [ $((n%2)) = 1 ]; then p="przed po"; else p="po przed"; fi
 for d in $p; do bash bieg.sh dist-$d $d gc $t $n; done
done; done
echo KONIEC
