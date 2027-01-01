S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; H=/home/user/bin/seki-heavy
P="krak:470,-66,90 grodzka:640,50,-60 podz:795,339,-90 nab:2450,180,90"
go() { echo "== $1 $2"; $H timeout 900 node v-fbruk2-zdj.mjs $S/v-fbruk2-$1 $S/v-fbruk2-k/$2-$1 "$3" $4 $5 $6 $7 $8; }
for v in przed po; do go $v full-high "weather=rain&quality=high&crowd=off&traffic=off&look=full" 22 $P; done
for v in przed po; do go $v elew-low "weather=rain&quality=low&crowd=off&traffic=off&look=full,elewacje" 22 $P; done
for v in przed po; do go $v brak-high "weather=rain&quality=high&crowd=off&traffic=off" 22 krak:470,-66,90 podz:795,339,-90; done
for v in przed po; do go $v elew-high "weather=rain&quality=high&crowd=off&traffic=off&look=full,elewacje" 22 grodzka:640,50,-60 nab:2450,180,90; done
for v in przed po; do go $v full-low "weather=rain&quality=low&crowd=off&traffic=off&look=full" 22 krak:470,-66,90 podz:795,339,-90; done
echo KONIEC
