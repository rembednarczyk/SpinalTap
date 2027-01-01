#!/bin/bash
# trzy.sh <katalog> <prefiks> [ziarna] [czas]   (MIEJSCA="nazwa:x,z ...")
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; Z=${3:-1,2,3,4,5,6,7,8,9,10,11,12,13,14}
for q in ${MIEJSCA:-dmow:1098,266 cyb:2505,255 moh:1095,465}; do /home/user/bin/seki-heavy $R/m.sh $1 $2-${q%%:*} ${q#*:} $Z ${4:-60}; done
