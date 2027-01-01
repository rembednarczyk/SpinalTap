#!/bin/bash
# seria.sh <out>: buduje dist-r4, kadry kat (nocne twarze) i cien (Mori 3 ujęcia, usta)
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; ./buduj.sh $PWD/dist-r4 > r4/$1.log 2>&1
r4/runn.sh r4/$1-kat.log kat nowe r4/$1 g-seki-15,g-mori-15,g-kaito-15,g-przech-15,g-ganger-15,g-policjant-15
r4/runn.sh r4/$1-cien.log cien nowe r4/$1 m-l,m-p,m-0,g-policjant-13,g-seki-13,g-mori-30
echo KONIEC >> r4/$1.log
