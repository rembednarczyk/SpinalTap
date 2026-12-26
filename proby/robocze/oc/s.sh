cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm
H="/home/user/bin/seki-heavy timeout 900 node zdj.mjs"
N="weather=rain&look=full,elewacje"
P=p3b2/dist-po; Q=wspolne/f2a2439/dist
$H $P /tmp/claude-0/s/999399459739/scratchpad/oc/po "$N" 22 nawis,jarzmo,wodociag,taras,klin,klin2 /tmp/claude-0/s/999399459739/scratchpad/oc/k.json
$H $P /tmp/claude-0/s/999399459739/scratchpad/oc/po "$N" 22 dach2,kurt20,kurt50 /tmp/claude-0/s/999399459739/scratchpad/oc/k.json
$H $Q /tmp/claude-0/s/999399459739/scratchpad/oc/przed "$N" 22 nawis,jarzmo,wodociag,taras,klin,kurt20 /tmp/claude-0/s/999399459739/scratchpad/oc/k.json
$H $P /tmp/claude-0/s/999399459739/scratchpad/oc/po "weather=clear&look=full,elewacje" 13 klin,wodociag,jarzmo /tmp/claude-0/s/999399459739/scratchpad/oc/k.json
echo KONIEC
