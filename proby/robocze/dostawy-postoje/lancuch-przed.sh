#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje
export W=/tmp/claude-0/s/999399459739/scratchpad/dostawy-main
while kill -0 $1 2>/dev/null; do sleep 3; done
./bieg.sh przed-s1 stoi 1,2,3,4,5,6
./bieg.sh przed-s2 stoi 7,8,9,10,11,12
P_HOUR=10 ./bieg.sh przed-g10 jazda 1,2,3
