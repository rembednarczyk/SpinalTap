cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; H="/home/user/bin/seki-heavy timeout 900"; P="crowd=off&traffic=off&look=full,elewacje"
$H node zdj.mjs ${1:-dist-r4} ${2:-r4} "weather=rain&$P" 22 portal3,klin-gora,kart,koi,prog kadry2.json
KW=720 KH=1280 $H node zdj.mjs ${1:-dist-r4} ${2:-r4} "weather=rain&$P" 22 zdobienia-pion kadry2.json
echo KONIEC-R4
