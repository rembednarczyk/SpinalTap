P=/tmp/claude-0/s/999399459739/scratchpad/pm; cd $P; L=$P/p3a3a/fin-seria.log; : > $L
python3 - <<'Y'
import json
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/'
k=json.load(open(P+'fin-a.json'))['kadry']; json.dump(k,open(P+'kadry7.json','w'))
Y
z() { mkdir -p p3a3a/fin/$2; /home/user/bin/seki-heavy timeout 900 node zdj-p3a3.mjs p3a3a/$1 p3a3a/fin/$2 "weather=rain&look=full,elewacje&crowd=off&traffic=off$5" $3 $4 p3a3a/kadry7.json 2>&1 | grep -v "Driver\|Canvas2D\|skeleton" | cut -c1-400 >> $L; echo "koniec $2 $3 $4" >> $L; }
z dist-finisz po 22 sc3,zdobienia,plb,m0,ramen,koi
z dist-finisz po 13 zdobienia,prog
z dist-przed-finisz przed 22 ramen,m0
z dist-finisz tel 22 plb "&quality=low"
echo KONIEC >> $L
