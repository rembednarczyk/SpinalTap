S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/pm
q="weather=clear&crowd=off&traffic=off&models=off"
r(){ /home/user/bin/seki-heavy timeout 900 node zdj.mjs patronka/dist-$1 $S/v-patronka-zdj/$2 "$3" 22 $4 $S/v-patronka-kadry.json; }
r koniec ruch-15 "$q&look=full,elewacje" p0,p1,p2,p3,wsch25
r koniec ruch-40 "$q&look=full,elewacje" d0,d1,d2,d3
r przed ruch-przed "$q&look=full,elewacje" p0,p1,d0,d1,wsch25
for l in full brak; do p="$q"; [ $l = full ] && p="$q&look=full"; r przed $l-a "$p" m10,wsch25,zdobienia; r przed $l-b "$p" m10,wsch25,zdobienia; r koniec $l-po "$p" m10,wsch25,zdobienia; done
echo KONIEC
