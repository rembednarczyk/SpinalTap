cd /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-wt
while ! grep -q KONIEC /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl.log 2>/dev/null; do sleep 5; done
for l in hebi raised; do sed -i "/^    $l: decalWalls/d" tools/osm-import/src/props-build.ts; /home/user/bin/seki-heavy timeout 800 pnpm -s osm:props > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm-$l.log 2>&1; echo "$l kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm.txt; git diff --stat -- packages/app/public/map | tail -1 >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm.txt; git checkout -q -- tools/osm-import/src/props-build.ts packages/app/public/map packages; done
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-pm.txt
