S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-okna; W="weather=clear&crowd=off&traffic=off&models=off"
r(){ /home/user/bin/seki-heavy timeout 600 node tools/zdjecia/src/v-okna.ts $S/v-okna-out/$1 "$W&$2" 800x450 $3 $4 > $S/v-okna-out/$1.log 2>&1; echo "kod $?" >> $S/v-okna-out/$1.log; }
while pgrep -f "v-okna.ts.*high-elew" >/dev/null; do sleep 3; done
r low-none "quality=low" ulica 22,13
r high-full "quality=high&look=full" ulica 22,13
r low-full "quality=low&look=full" ulica 22,13
r high-none "quality=high" ulica 22,13
r high-farba "quality=high&look=full,elewacje,farba" ulica 22
echo KONIEC > $S/v-okna-out/serie.done
