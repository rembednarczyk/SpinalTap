#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; cd $P/..
for i in 1 2 3; do for w in "m wspolne/f2a2439/dist" "g p3b2/dist-r4"; do set -- $w; mkdir -p p3b2/z5/$1$i
/home/user/bin/seki-heavy timeout 400 node p3b2/zero.mjs $2 p3b2/z5/$1$i 'weather=clear' 22 polnoc >> $P/zero5.log 2>&1; done; done; echo K > $P/zero5.done
