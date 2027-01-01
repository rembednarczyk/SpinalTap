#!/bin/bash
# Pomiary G-2318/G-2323: po = wt-po (2a57981bd), przed = wt-przed (origin/main z #2249). Wynik: out/mars-po.txt, out/mars-przed.txt, czyt.py po|przed
O=/tmp/claude-0/s/999399459739/scratchpad/grzezna; cd $O; export ZM=gz-mars2.ts GZ_CO=1
WT=$O/wt-po ./mars.sh po 1 2 3 > out/mars-po.txt 2>&1
WT=$O/wt-przed ./mars.sh przed 1 2 3 > out/mars-przed.txt 2>&1
rm -f out/po-*.jsonl out/przed-*.jsonl; ./zycie.sh $O/wt-po po; ./zycie.sh $O/wt-przed przed
echo KONIEC-CALOSC >> out/gotowe
