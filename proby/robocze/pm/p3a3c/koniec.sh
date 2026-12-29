#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c
./bud.sh dist-po; tail -1 bud-dist-po.log; ./seria.sh dist-po po > seria-po.log 2>&1; python3 ark1.py; echo ZROBIONE
