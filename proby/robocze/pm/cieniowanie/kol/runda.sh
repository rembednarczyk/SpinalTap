#!/bin/bash
# runda.sh <nazwa> <dzis|nowe>: kadry obsady w słońcu, cieniu, klinice i nocą
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; n=$1; j=$2
node kol/zl.mjs cien $j kol/$n m3; node kol/zl.mjs rzadA $j kol/$n rzad; export SC=sceny5.json; node kol/zl.mjs slonce,klinika $j kol/$n m3; node kol/zl.mjs slonce $j kol/$n g-seki-15
