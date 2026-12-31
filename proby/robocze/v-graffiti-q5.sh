cd /tmp/claude-0/s/999399459739/scratchpad
while pgrep -f "node v-graffiti-wid2.mjs|v-graffiti-mut|v-graffiti-dow" >/dev/null || ! grep -q KONIEC v-graffiti-pm.txt; do sleep 4; done
/home/user/bin/seki-heavy timeout 880 node v-graffiti-zdj4.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-k6 "weather=clear&crowd=off&traffic=off&models=off" 13 nabrzeze90,piece-mzyk,roller-jutro,throwup-mgla,hebi-hebi-szablon,tag-tag-nana v-graffiti-k6.json > v-graffiti-k6b.log 2>&1
/home/user/bin/seki-heavy timeout 300 node v-graffiti-zdj.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-k6m "weather=clear&crowd=off&traffic=off&models=off" 13 nabrzeze90 v-graffiti-k6.json > v-graffiti-k6m.log 2>&1
echo KONIEC5 >> v-graffiti-k6m.log
