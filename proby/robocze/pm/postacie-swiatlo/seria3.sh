#!/bin/bash
# seria2.sh: Kurosawa, przechodnie, ubrana Seki i włosy na tle nieba, przed i po; b/, log seria2.log
P=/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo; cd $P
node zywa2.mjs 8798 > zywa3.log 2>&1 & Z=$!; echo $Z > zywa3.pid; sleep 3
j(){ echo "== $*"; bash z2.sh "{\"dist\":\"$P/dist-$1\",\"out\":\"$P/b\",\"przyr\":\"-$1\",\"nazwa\":\"$2\",\"q\":\"high\",\"par\":\"$3\",\"lista\":\"$4\"}"; }
for d in przed po; do
 j $d slonce-B "" nogi-p-25-t2+nogi-l-25-t3+nogi-r-25-t4+nogi-p-25-t5+nogi-l-25-t6+nogi-r-25-t1
done
curl -s --data-binary stop http://127.0.0.1:8798/; echo KONIEC-SERII3
