# r4-licz.sh <katalog> <log serii> <wyjscie> <pid serii>: liczy plamki kazdej skonczonej postaci
cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; R=$1; : > $3
while :; do zyje=0; kill -0 $4 2>/dev/null && zyje=1
for k in $(grep -oE '^[a-z-]+ \{' $2 | tr -d ' {'); do grep -q "^$k/" $3 || python3 r4-plamki.py $R $(ls -d $R/$k/* | awk -F/ '{print $(NF-1)"/"$NF}') >> $3; done
[ $zyje = 0 ] && break; sleep 20; done; echo KONIEC >> $3
