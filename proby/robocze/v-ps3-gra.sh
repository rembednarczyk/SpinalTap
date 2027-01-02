#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad
node pm/v-ps3/v-zywa.mjs 8951 > v-ps3-zywa-$1.log 2>&1 & P=$!
sleep 4; node v-ps3-par.mjs v-ps3-$1.json > v-ps3-$1.log 2>&1; wait $P
