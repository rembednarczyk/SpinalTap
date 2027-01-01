#!/bin/bash
# Pomiary po ostatnim commicie G-2316: marsz po (ziarna 1-3), marsz przed (2, 3), 19 pełnych przebiegów po. Wynik: out/mars-po.txt, out/mars-przed.txt, out/po-*.jsonl
O=/tmp/claude-0/s/999399459739/scratchpad/grzezna; cd $O; export ZM=gz-mars2.ts GZ_CO=1
rm -f out/po-*.jsonl; WT=$O/wt-po ./mars.sh po 1 2 3 > out/mars-po.txt 2>&1
./zycie.sh $O/wt-po po
WT=$O/wt-przed ./mars.sh przed 1 2 3 > out/mars-przed.txt 2>&1
echo KONIEC-CALOSC2 >> out/gotowe
