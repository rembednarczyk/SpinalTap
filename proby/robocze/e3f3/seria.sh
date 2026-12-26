#!/bin/bash
# seria.sh <nazwa> <co-ile> <postacie>
D=/tmp/claude-0/s/999399459739/scratchpad/e3f3; cd $D; t=$1; F=${4:-n1}
for k in $3; do bash pozy.sh $D/pozy/$t $k $D/mori/$F.vrm; done; echo "== $t"
for k in $3; do python3 -I szybko.py $k $t:$D/mori/$F.vrm | cut -c1-124 | sed "s/^/$k /"; done
for k in $3; do python3 -I widac.py $k $2 zwrot $t:$D/mori/$F.vrm; done
echo KONIEC
