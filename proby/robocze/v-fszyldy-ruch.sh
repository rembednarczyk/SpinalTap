cd /tmp/claude-0/s/999399459739/scratchpad
R="1 -92 378 6 -96.5"
/home/user/bin/seki-heavy timeout 800 node v-fszyldy-ruch.mjs pm/fszyldy/dist-po v-fszyldy-r/po-full "weather=clear&look=full&crowd=off&traffic=off&models=off&quality=high" 340 1.7 -92 385 6 -96.5 0.07 14 > v-fszyldy-r1.log 2>&1
/home/user/bin/seki-heavy timeout 800 node v-fszyldy-ruch.mjs pm/fszyldy/dist-po v-fszyldy-r/po-elew "weather=clear&look=full,elewacje&crowd=off&traffic=off&models=off&quality=high" 340 1.7 -92 385 6 -96.5 0.07 14 > v-fszyldy-r2.log 2>&1
/home/user/bin/seki-heavy timeout 800 node v-fszyldy-ruch.mjs v-fszyldy-main/packages/app/dist v-fszyldy-r/przed-elew "weather=clear&look=full,elewacje&crowd=off&traffic=off&models=off&quality=high" 340 1.7 -92 385 6 -96.5 0.07 14 > v-fszyldy-r3.log 2>&1
/home/user/bin/seki-heavy timeout 800 node v-fszyldy-ruch.mjs pm/fszyldy/dist-po v-fszyldy-r/po-tel "weather=clear&look=full&crowd=off&traffic=off&models=off&quality=low" 340 1.7 -92 385 6 -96.5 0.07 14 > v-fszyldy-r4.log 2>&1
