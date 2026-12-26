#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; cd $P/..
while [ ! -f $P/r4b.done ]; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 node p3b2/zero.mjs p3b2/dist-r4 p3b2/zero-r4 'weather=clear' 22 gora,polnoc,kurt50 > $P/zero4.log 2>&1; echo $? > $P/zero4.done
