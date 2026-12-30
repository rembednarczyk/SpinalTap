#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
for c in 0,150 150,300; do for k in nowe dzis; do CZESC=$c $O/sam.sh timeout 900 node $O/ulica.mjs film $k $O/u4.json || echo "BŁĄD $k $c"; done; done; echo GOTOWE
