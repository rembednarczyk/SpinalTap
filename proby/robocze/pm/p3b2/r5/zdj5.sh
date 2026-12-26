# zdj5.sh <dist> <out>: noc 5 kadrów, potem dzień 1
cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm
/home/user/bin/seki-heavy timeout 900 node zdj.mjs $1 $2 "weather=rain&look=full,elewacje" 22 klin,ulica,szczyt,jarzmo,gal,wodociag p3b2/r5/k5.json
/home/user/bin/seki-heavy timeout 900 node zdj.mjs $1 $2 "weather=clear&look=full,elewacje" 13 klin,wodociag p3b2/r5/k5.json
echo KONIEC
