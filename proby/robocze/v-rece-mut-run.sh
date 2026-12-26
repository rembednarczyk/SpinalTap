#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
cd $S/v-rece-po
for n in 1 2 3; do node tools/dowod/src/mutate.ts $S/v-rece-mut$n.json --out $S/v-rece-mut-out$n > $S/v-rece-mut$n.log 2>&1; echo "koniec mut$n $?"; done
