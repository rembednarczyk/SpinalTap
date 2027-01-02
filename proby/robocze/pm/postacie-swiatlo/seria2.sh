#!/bin/bash
# seria2.sh: Kurosawa, przechodnie, ubrana Seki i włosy na tle nieba, przed i po; b/, log seria2.log
P=/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo; cd $P
node zywa2.mjs 8798 > zywa2.log 2>&1 & Z=$!; echo $Z > zywa2.pid; sleep 3
j(){ echo "== $*"; bash z2.sh "{\"dist\":\"$P/dist-$1\",\"out\":\"$P/b\",\"przyr\":\"-$1\",\"nazwa\":\"$2\",\"q\":\"high\",\"par\":\"$3\",\"lista\":\"$4\"}"; }
for d in przed po; do
 j $d slonce-K "" kurosawa-l-20+t2-l-20+t5-r-20+seki-l-20+seki-rd-13
 j $d slonce-D "" hana-rd-9+t1-rd-9
 j $d cien-D look=full mori-l-13
done
curl -s --data-binary stop http://127.0.0.1:8798/; echo KONIEC-SERII2
