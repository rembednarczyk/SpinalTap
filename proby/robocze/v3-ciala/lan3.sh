#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/v3-ciala
until [ -f $S/lan2.done ]; do sleep 3; done
V3_FPS=60 V3_MO=5,33 bash $S/run.sh baza $S/baza60.jsonl
V3_FPS=30 V3_MO=17 bash $S/run.sh baza $S/baza30.jsonl
V3_FPS=120 V3_MO=47 bash $S/run.sh baza $S/baza120.jsonl
echo KONIEC > $S/lan3.done
