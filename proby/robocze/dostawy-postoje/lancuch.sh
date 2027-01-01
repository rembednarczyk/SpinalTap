#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje
M=/tmp/claude-0/s/999399459739/scratchpad/dostawy-main
W=$M ./bieg.sh przed-s1 stoi 1,2 . "" 100
W=$M ./bieg.sh przed-s2 stoi 3,4 . "" 100
P_HOUR=10 W=$M ./bieg.sh przed-g10 jazda 1,2,3 "Grodzka|Rynek|Krakowskie"
