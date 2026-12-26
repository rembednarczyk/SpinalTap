S=/tmp/claude-0/s/999399459739/scratchpad
cd $S/rece3-foto; /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece3-arkusz.ts $S/rece3/po2 stanie-przod,stanie-tyl,chod-przod,chod-tyl,bieg-przod,bieg-tyl > $S/rece3/po2.log 2>&1; echo KONIEC $? >> $S/rece3/po2.log
cd $S/rece3-main; /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece3-arkusz.ts $S/rece3/dzis ranny-stoi > $S/rece3/dzis.log 2>&1; echo KONIEC $? >> $S/rece3/dzis.log
