S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-okna; W="weather=clear&crowd=off&traffic=off&models=off"
r(){ /home/user/bin/seki-heavy timeout 880 node tools/zdjecia/src/v-okna.ts $S/v-okna-out/$1 "$W&$2" 960x540 $3 $4 > $S/v-okna-out/$1.log 2>&1; echo "kod $?" >> $S/v-okna-out/$1.log; }
r high-elew "quality=high&look=full,elewacje" ulica,okno 22,13
r low-none "quality=low" ulica,okno 22,13
r high-full "quality=high&look=full" ulica,sklep 22,13
r low-full "quality=low&look=full" ulica,okno 22,13
r high-none "quality=high" ulica 22,13
r high-farba "quality=high&look=full,elewacje,farba" ulica 22
echo KONIEC > $S/v-okna-out/serie.done
