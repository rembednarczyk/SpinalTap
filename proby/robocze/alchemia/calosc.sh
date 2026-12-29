#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/alchemia
/home/user/bin/seki-heavy timeout 890 bash $P/paczka.sh "po jazda 2 [150,-300]" "przed jazda 2 [150,-300]" "przed jazda 3 [150,-300]" "po jazda 3 [150,-300]"
/home/user/bin/seki-heavy timeout 890 bash $P/paczka.sh "po dojazd40 1 [416,-330]" "po dojazd80 1 [416,-330]" "po dojazd14 1 [416,-330]"
echo KONIEC
