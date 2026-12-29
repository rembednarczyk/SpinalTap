cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; H="/home/user/bin/seki-heavy timeout 900"; P="crowd=off&traffic=off&look=full,elewacje"
bash bud.sh dist-po; mkdir -p po
$H node zdj.mjs dist-po po "weather=rain&$P" 22 zdobienia,portal-caly,bok,portal3,kart3 kadry-r4.json
KW=720 KH=1280 $H node zdj.mjs dist-po po "weather=rain&$P" 22 zdobienia-pion kadry-r4.json
$H node zdj.mjs dist-po po "weather=clear&$P" 13 zdobienia,portal3 kadry-r4.json
$H node zdj.mjs dist-po po/tel "weather=rain&quality=low&$P" 22 zdobienia,portal3 kadry-r4.json
$H node zdj.mjs dist-po po/full "weather=rain&crowd=off&traffic=off&look=full" 22 zdobienia,portal3 kadry-r4.json
echo KONIEC
