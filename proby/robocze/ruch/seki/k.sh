#!/bin/bash
# k.sh <n>: pomiar 3 ruchów do k<n>.json w tle
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki; PORO_FPS=60 $S/mierz.sh $S/k$1b.json bieg; PORO_FPS=30 $S/mierz.sh $S/k$1.json wstawanie-ogluszony,wstawanie-powalony
