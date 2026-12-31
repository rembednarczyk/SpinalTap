#!/bin/bash
until grep -q "by rc" /tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/po4/gotowe; do sleep 15; done
/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/mierz.sh /tmp/claude-0/s/999399459739/scratchpad/rad-dom-po1 po5 put:2 turn:2 kap:1
git -C /tmp/claude-0/s/999399459739/scratchpad/rad-dom-po1 checkout -q --detach c3428612817180bb41e66a82bb40ffd054f14ea5; git -C /tmp/claude-0/s/999399459739/scratchpad/rad-dom-baza checkout -q --detach origin/main
/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/mierz.sh /tmp/claude-0/s/999399459739/scratchpad/rad-dom-po1 po6 calls:2 slow:2 traf:2
/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/mierz.sh /tmp/claude-0/s/999399459739/scratchpad/rad-dom-baza przed6 calls:2 slow:2 traf:2
