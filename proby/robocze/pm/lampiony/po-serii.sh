#!/bin/bash
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd $L; rm -f koszt2.log
while ! grep -q koniec seria2.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 node migot.mjs $L/dist-po $L/mig-po > mig-po.log 2>&1
/home/user/bin/seki-heavy timeout 900 node koszt2.mjs high $L/../cien-resztki/dist-przed $L/dist-po > koszt2.log 2>&1; echo "koniec $?" >> koszt2.log
