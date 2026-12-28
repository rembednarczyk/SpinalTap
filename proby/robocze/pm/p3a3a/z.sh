# z.sh <dist> <kat> <parametry> <godz> <kadry>
P=/tmp/claude-0/s/999399459739/scratchpad/pm; cd $P; mkdir -p p3a3a/zdj5/$2
/home/user/bin/seki-heavy timeout 900 node zdj-p3a3.mjs p3a3a/$1 p3a3a/zdj5/$2 "weather=rain&look=full,elewacje&crowd=off&traffic=off$3" $4 $5 p3a3a/kadry6.json 2>&1 | grep -v "Driver\|Canvas2D\|skeleton" | cut -c1-900
