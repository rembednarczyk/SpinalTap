#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; H="/home/user/bin/seki-heavy timeout 900"; P="crowd=off&traffic=off"
$H node zdj.mjs dist-po po "weather=clear&$P&look=full,elewacje" 13 portal3 kadry.json
$H node zdj.mjs dist-po full-po "weather=clear&$P&look=full" 13 zdobienia,portal3,prog kadry.json
$H node zdj.mjs dist-przed full-przed "weather=clear&$P&look=full" 13 zdobienia,portal3,prog kadry.json
python3 ark1.py; echo ZROBIONE
