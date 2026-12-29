#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/v3-ciala
for c in "60 5,33" "30 17" "120 47"; do set -- $c; export V3_FPS=$1 V3_MO=$2; for w in po baza; do bash $S/run.sh $w $S/$w$1.jsonl; done; done; echo KONIEC > $S/lan.done
