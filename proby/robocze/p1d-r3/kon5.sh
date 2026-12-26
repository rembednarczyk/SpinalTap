#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; R=$S/p1d-r3; cd $R
/home/user/bin/seki-heavy timeout 900 node raw.mjs $S/pm/p1d/dist-po $R/out/m- "weather=rain&look=full,elewacje" 22 zdobienia,prog,mega > gm.log 2>&1; echo "kod $?" >> gm.log
