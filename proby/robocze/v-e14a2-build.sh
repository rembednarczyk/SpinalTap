cd /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-wt
timeout 1700 /home/user/bin/seki-heavy timeout 800 python3 -I tools/blender/characters/seki/build.py --out /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-zbud.vrm; echo kod $?
sha256sum /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-zbud.vrm packages/app/public/models/seki.vrm
