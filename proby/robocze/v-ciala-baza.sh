cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-baza
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/{corpse-hold,corpse-memory,death-walls,wall-probe,death-feet,death-drop,dropped-weapons-place,death-legs-model,death-hands-model,death-from-here}.test.ts --reporter=json --outputFile=/tmp/claude-0/s/999399459739/scratchpad/v-ciala-baza.json > /tmp/claude-0/s/999399459739/scratchpad/v-ciala-baza.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-wt
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/{corpse-hold,corpse-memory,death-walls,wall-probe,death-feet,death-drop,dropped-weapons-place,death-legs-model,death-hands-model,death-from-here}.test.ts --reporter=json --outputFile=/tmp/claude-0/s/999399459739/scratchpad/v-ciala-po.json > /tmp/claude-0/s/999399459739/scratchpad/v-ciala-po.log 2>&1
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v-ciala-po.log
