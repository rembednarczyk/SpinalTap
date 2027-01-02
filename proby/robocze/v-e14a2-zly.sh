cd /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-wt; export VITEST_MAX_WORKERS=2
timeout 900 /home/user/bin/seki-heavy timeout 500 python3 -I tools/blender/characters/seki/build.py --out /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-zly.vrm > /dev/null 2>&1
git checkout -- tools/blender/characters/seki/wholebody.py
cp /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-zly.vrm packages/app/public/models/seki.vrm
timeout 900 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/base-layer.test.ts tools/blender/test/body-lines.test.ts tools/blender/test/base-layer.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-zly.log 2>&1
git checkout -- packages/app/public/models/seki.vrm
timeout 900 /home/user/bin/seki-heavy timeout 500 node tools/mesh-tools/src/ktx2/bake.ts /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-wt/packages/app/public/models/seki.vrm --out /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-ktx2 --watki 2 > /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-ktx2.log 2>&1
sha256sum /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-ktx2/seki.vrm packages/app/public/models/ktx2/seki.vrm > /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-ktx2.sha
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/v-e14a2-zly.done
