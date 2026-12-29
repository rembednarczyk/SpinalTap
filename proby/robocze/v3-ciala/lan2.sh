#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/v3-ciala
until grep -q KOD $S/po60.jsonl.log; do sleep 3; done
V3_FPS=30 V3_MO=17 bash $S/run.sh po $S/po30.jsonl
V3_FPS=120 V3_MO=47 bash $S/run.sh po $S/po120.jsonl
echo KONIEC > $S/lan2.done
