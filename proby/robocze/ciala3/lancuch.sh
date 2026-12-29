#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/ciala3
until grep -q KOD bez60.jsonl.log 2>/dev/null; do sleep 2; done
B=$S/v-ciala3-baza; L=$S/v-ciala3-lok
for f in 120 30; do export C3_FPS=$f C3_MO=0,24; ./run.sh $L $S/ciala3/bez$f.jsonl; ./run.sh $B $S/ciala3/baza$f.jsonl; done
export C3_FPS=60 C3_MO=6,12,18,30,36,42,54,60,66 C3_V=1.4,2.4,4 C3_HANDS=0; ./run.sh $L $S/ciala3/bezN.jsonl; ./run.sh $B $S/ciala3/bazaN.jsonl
echo KONIEC > lancuch.log
