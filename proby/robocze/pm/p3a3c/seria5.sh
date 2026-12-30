O=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; cd $O; H="/home/user/bin/seki-heavy timeout 900"; P="crowd=off&traffic=off&look=full"
bash bud.sh dist-po; mkdir -p po5/n po5/r4 po5/wz po5/full
for d in "dist-po n" "dist-runda4 r4"; do set -- $d
$H node zdj.mjs $1 po5/$2 "weather=rain&$P,elewacje" 22 front8,portal3,lewo45,prawo45,ulica13,kart3 kadry5.json
$H node zdj.mjs $1 po5/$2 "weather=clear&$P,elewacje" 13 front8,portal3 kadry5.json
$H node zdj.mjs $1 po5/$2/low "weather=rain&quality=low&$P,elewacje" 22 portal3,ulica13 kadry5.json; done
echo KONIEC-A
$H node drzwi.mjs dist-po po5
for d in "dist-po n" "dist-przed m1" "dist-przed m2"; do set -- $d; $H node zdj.mjs $1 po5/full/$2 "weather=clear&$P" 22 front8,zdobienia kadry5.json; done
cd $O/../../wizja; for k in "front8 321.4,1.6,-80.6,321.4,2.3,-72.6,44,0" "portal3 321.4,1.6,-75.6,321.4,2.4,-72.6,70,0" "lewo45 317.6,1.6,-76.6,321.4,1.6,-72.6,62,0" "prawo45 325.2,1.6,-76.6,321.4,1.6,-72.6,62,0" "ulica13 324.5,1.6,-85.2,321.4,3.4,-72.6,45,0" "kart3 321.6,1.6,-76.2,321.4,3.3,-72.6,50,0"; do set -- $k; $H node shot.mjs pelna-moc zdobienia $O/po5/wz/$1.png --w 1280 --h 720 --p kam=$2; done
echo KONIEC-S5
