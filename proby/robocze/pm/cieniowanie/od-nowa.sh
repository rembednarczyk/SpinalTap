#!/bin/bash
# buduje dist-po z drzewa roboczego i otwiera zywa.mjs od nowa
S=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; cd $S; node zl.mjs stop 2>/dev/null; ./buduj.sh $S/dist-po 2>&1 | tail -5
(setsid node zywa.mjs 8791 > zywa.log 2>&1 & echo $! > zywa.pid); sleep 6; cat zywa.log
