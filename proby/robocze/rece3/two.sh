#!/bin/bash
# two.sh "ENV A" "ENV B" cast pozy seeds
cd /tmp/claude-0/s/999399459739/scratchpad/rece3
(env $1 V_FULL=1 ./run.sh po $PWD/A.txt $3 $4 ${5:-1} > A.done & sleep 2; env $2 V_FULL=1 ./run.sh po $PWD/B.txt $3 $4 ${5:-1} > B.done; wait)
grep FAIL A.done B.done; echo "A $1"; grep skok A.txt | cut -c1-215; echo "B $2"; grep skok B.txt | cut -c1-215
