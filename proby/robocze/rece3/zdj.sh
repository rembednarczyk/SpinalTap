S=/tmp/claude-0/s/999399459739/scratchpad/rece3; cd $S-foto
/home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece3-arkusz.ts $S/$1 $2 > $S/$1.log 2>&1; echo KONIEC $? >> $S/$1.log
