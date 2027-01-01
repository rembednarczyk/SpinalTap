#!/bin/bash
# otwiera grę z obsadą na porcie 8792 (jedno miejsce kolejki); stop przez zl4 stop
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
exec /home/user/bin/seki-heavy timeout 5400 node zywa4.mjs 8792
