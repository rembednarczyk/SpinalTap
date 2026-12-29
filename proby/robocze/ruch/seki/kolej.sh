#!/bin/bash
# po koncowe.sh: testy.sh, potem przejścia
while ! grep -q KONIEC /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koncowe.log; do sleep 3; done
/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/testy.sh
/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/przej2.sh przejscia-koniec.json > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/przejscia-koniec.txt 2>&1; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/przejscia-koniec.txt
