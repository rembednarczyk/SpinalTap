#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz
until grep -q KONIEC $S/atlas.log; do sleep 2; done
exec /home/user/bin/seki-heavy timeout 1500 node --max-old-space-size=3500 $S/serwer.ts > $S/serwer.log 2>&1
