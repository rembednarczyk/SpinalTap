cd /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-wt
/home/user/bin/seki-heavy timeout 880 python3 tools/graffiti/graffiti.py --procesy 2 > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gen.log 2>&1; echo "kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gen.log
git status --short >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gen.log; sha256sum packages/app/public/textures/graffiti*.webp >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gen.log
/home/user/bin/seki-heavy timeout 1500 pnpm -s osm:props > /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-props.log 2>&1; echo "kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-props.log
git status --short >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-props.log; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-props.log
