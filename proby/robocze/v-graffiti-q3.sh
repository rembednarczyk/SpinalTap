cd /tmp/claude-0/s/999399459739/scratchpad
while ! grep -q KONIEC v-graffiti-gl.log; do sleep 4; done
/home/user/bin/seki-heavy timeout 880 node v-graffiti-zdj.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-k6 "weather=clear&crowd=off&traffic=off&models=off" 13 nabrzeze90,piece-mzyk,roller-jutro,throwup-mgla,hebi-hebi-szablon,tag-tag-nana v-graffiti-k6.json > v-graffiti-k6.log 2>&1
/home/user/bin/seki-heavy timeout 880 node v-graffiti-zdj.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-k6 "weather=rain&look=full,elewacje&crowd=off&traffic=off&models=off" 22 nabrzeze90,piece-mzyk,throwup-mgla v-graffiti-k6.json >> v-graffiti-k6.log 2>&1
echo KONIEC3 >> v-graffiti-k6.log
