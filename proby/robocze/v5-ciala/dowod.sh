cd /tmp/claude-0/s/999399459739/scratchpad/v5-ciala/wt
export VITEST_MAX_WORKERS=2
D=/home/user/bin/seki-heavy
$D timeout 600 pnpm dowod packages/sim/test/corpse-in-air.test.ts --files packages/sim/src/systems/death-system.ts packages/sim/src/world/body-loot.ts --base origin/main > ../dow2195sim.log 2>&1
$D timeout 600 pnpm dowod packages/engine/test/death-drop.test.ts --files packages/engine/src/renderer/character-deaths.ts packages/engine/src/renderer/character-views.ts --base origin/main > ../dow2195eng.log 2>&1
$D timeout 600 pnpm dowod packages/engine/test/death-walls.test.ts --files packages/engine/src/renderer/clips/death-reach.ts --base origin/main > ../dow2194.log 2>&1
$D timeout 900 pnpm dowod packages/engine/test/lying-skin.test.ts --files packages/engine/src/renderer/knockout-pose.ts packages/engine/src/renderer/character-models.ts --base origin/main > ../dow2193.log 2>&1
$D timeout 300 pnpm exec vitest run tools/map-przelicz > ../mapprz.log 2>&1
echo ok > ../dowod.done
