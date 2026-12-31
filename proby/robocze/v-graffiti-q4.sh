cd /tmp/claude-0/s/999399459739/scratchpad
while pgrep -f "node v-graffiti-wid.mjs" >/dev/null; do sleep 3; done
/home/user/bin/seki-heavy timeout 880 node v-graffiti-zdj.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-k6 "weather=clear&crowd=off&traffic=off&models=off" 13 nabrzeze90,piece-mzyk,roller-jutro,throwup-mgla,hebi-hebi-szablon,tag-tag-nana v-graffiti-k6.json > v-graffiti-k6.log 2>&1
/home/user/bin/seki-heavy timeout 600 node v-graffiti-wid2.mjs 0 13 > v-graffiti-wid2.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-wt
timeout 1500 pnpm -s mutate /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-mut > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-mut.log 2>&1
F=$(git diff --name-only origin/main...HEAD -- packages/app/public/map | tr '\n' ' ')
timeout 900 pnpm -s dowod tools/osm-import/test/graffiti-map.test.ts packages/engine/test/wall-graffiti.test.ts packages/engine/test/decal-models.test.ts --files $F packages/engine/src/npr/toon-material-factory.ts packages/engine/src/npr/toon-material.ts packages/engine/src/npr/presets.ts packages/engine/src/renderer/mapcity/decal-models.ts packages/engine/src/renderer/mapcity/decal-paint.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-dow > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-dow.log 2>&1
sed -i "/^    raised: decalWalls/d" tools/osm-import/src/props-build.ts; /home/user/bin/seki-heavy timeout 800 pnpm -s osm:props > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm-raised.log 2>&1; echo "raised kod $?" > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm.txt; git diff --stat -- packages/app/public/map | tail -1 >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm.txt
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm.txt
