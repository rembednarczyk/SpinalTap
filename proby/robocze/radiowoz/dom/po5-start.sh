#!/bin/bash
until grep -q "by rc" /tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/po4/gotowe; do sleep 15; done
/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/mierz.sh /tmp/claude-0/s/999399459739/scratchpad/rad-dom-po1 po5 put:2 turn:2 calls:2 traf:2 kap:1
