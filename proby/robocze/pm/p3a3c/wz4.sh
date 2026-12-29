cd /tmp/claude-0/s/999399459739/scratchpad/wizja; O=../pm/p3a3c/wz4
for k in "bok 325.2,1.6,-75.2,320.8,3.4,-72.6,60,0" "portal3 319.6,1.6,-76.2,319.6,3.6,-72.6,70,0"; do set -- $k
/home/user/bin/seki-heavy timeout 300 node shot.mjs pelna-moc zdobienia $O/$1.png --w 1280 --h 720 --p kam=$2; done
cd ../pm/p3a3c; mkdir -p po-runda3/full; /home/user/bin/seki-heavy timeout 900 node zdj.mjs dist-runda3 po-runda3/full "weather=rain&crowd=off&traffic=off&look=full" 22 zdobienia,portal3 kadry-r4.json
echo KONIEC-WZ
