cd /tmp/claude-0/s/999399459739/scratchpad; P="weather=clear&crowd=off&traffic=off&models=off"; S=$PWD
while ! grep -q KONIEC v-graffiti-k6m.log 2>/dev/null; do sleep 3; done
/home/user/bin/seki-heavy timeout 400 node v-graffiti-zdj4.mjs $S/pm/graffiti/dist-po $S/v-graffiti-k6 "$P" 13 alchemia-dal v-graffiti-k8.json > v-graffiti-k8.log 2>&1
/home/user/bin/seki-heavy timeout 400 node v-graffiti-zdj4.mjs $S/pm/cieniowanie/dist-po $S/v-graffiti-k6m "$P" 13 alchemia-dal v-graffiti-k8.json >> v-graffiti-k8.log 2>&1
echo KONIEC >> v-graffiti-k8.log
cd $S/v-graffiti-wt
python3 $S/v-graffiti-mr.py > $S/v-graffiti-mr.log 2>&1
