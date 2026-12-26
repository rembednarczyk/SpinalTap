#!/bin/bash
N=$1; cd /tmp/claude-0/s/999399459739/scratchpad/pm
until grep -q KONIEC p3b3/r$N.log 2>/dev/null; do sleep 2; done
/home/user/bin/seki-heavy timeout 900 node p3b3/migot.mjs p3b3/dist-r$N p3b3/mig$N > p3b3/mig$N.log 2>&1
