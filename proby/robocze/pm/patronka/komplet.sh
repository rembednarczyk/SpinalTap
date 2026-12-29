#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/patronka
D=patronka/dist-po
bash seria.sh $D f/deszcz rain 22 m10,chodnik,m40,zachod2,twarz,reka
bash seria.sh $D f/deszcz rain 22 krok0,krok1,krok2
bash seria.sh $D f/sucho clear 22 m10,m40
bash seria.sh $D f/dzien clear 13 m10,twarz,m40
bash seria.sh $D f/low rain 22 m10,m40,reka "&quality=low"
bash seria.sh patronka/dist-przed f/przed rain 22 m10,chodnik,m40
bash seria.sh patronka/dist-przed f/przed clear 13 m10
echo koniec
