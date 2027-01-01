#!/bin/bash
# war.sh <wariant|main|_> : Cicha 2,8,26,30 i zakręt Chmielnej (-93;325), 12 ziaren
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; d=$R/exp; [ $1 = main ] && d=$R/main; export VAR=$1
/home/user/bin/seki-heavy $R/m.sh $d w-$1-cicha -188,152 2,8,26,30 60 60
/home/user/bin/seki-heavy $R/m.sh $d w-$1-zakr -93,325 1,2,3,4,5,6,7,8,9,10,11,12 60 60 -93,265
echo ok > $R/w-$1.done
