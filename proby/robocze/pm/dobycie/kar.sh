#!/bin/bash
while [ ! -e przed.ok ]; do sleep 3; done
BUD=1 ./run2.sh sl3.json t5 seki-karabin seki-pm pol-karabin kurtka-karabin str-pm seki-strzelba
./run2.sh pr2.json t4; ./run2.sh zm2.json t3
