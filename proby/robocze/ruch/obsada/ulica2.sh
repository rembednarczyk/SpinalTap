#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
while kill -0 $(cat $O/ulica.pid) 2>/dev/null; do sleep 10; done
CZESC=81,150 $O/sam.sh timeout 900 node $O/ulica.mjs film dzis $O/u4.json; echo "kod $?"
# drugi kawałek dziś, gdyby urwał go limit czasu
n=$(ls $O/ulica/dzis | grep -c png); [ $n -lt 300 ] && CZESC=$((n-1)),300 $O/sam.sh timeout 900 node $O/ulica.mjs film dzis $O/u4.json
echo GOTOWE
