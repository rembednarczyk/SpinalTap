#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rz
while ! grep -q KONIEC1b gotowe 2>/dev/null; do sleep 3; done
export LIM=860
/home/user/bin/seki-heavy timeout 880 bash -c "(V_FILE=luk.ts ./odpal.sh po sam sam; V_FILE=luk.ts ./odpal.sh przed sam sam; V_FILE=koszt.ts ./odpal.sh po koszt koszt) & (V_FILE=luk.ts ./odpal.sh po ona ona) & wait"
(cd $S/v-rz-po && timeout 1500 pnpm mutate $S/v-rz/mut.json --out $S/v-rz/mut > $S/v-rz/mut.log 2>&1; echo "mut rc $?" >> $S/v-rz/gotowe)
/home/user/bin/seki-heavy timeout 880 bash -c "V_FILE=luk.ts ./odpal.sh przed ona ona"
echo KONIEC2 >> gotowe
