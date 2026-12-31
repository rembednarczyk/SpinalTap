#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-dom
export V_NEW=1 V_TR=30
./bieg.sh po tr calls 5400 0/1 'calls 30 20 7001' & ./bieg.sh przed tr calls 5400 0/1 'calls 30 20 7001' & wait
