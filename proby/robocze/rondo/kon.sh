R=/tmp/claude-0/s/999399459739/scratchpad/rondo; rm -f $R/kon.done
/home/user/bin/seki-heavy bash $R/hasz.sh
for p in "main m" "exp k"; do set -- $p; /home/user/bin/seki-heavy $R/m.sh $R/$1 $2-cicha24 -188,152 1,2,3,4,5,6,7,8,9,10,11,12 60 60; /home/user/bin/seki-heavy $R/m.sh $R/$1 $2-cicha48 -188,152 13,14,15,16,17,18,19,20,21,22,23,24 60 60; done
echo ok > $R/kon.done
