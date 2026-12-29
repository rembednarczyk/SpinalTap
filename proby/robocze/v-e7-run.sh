S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-e7-w; export VITEST_MAX_WORKERS=2
V_OUT=$S/v-e7-head timeout 800 pnpm exec vitest run packages/engine/test/v-e7-probe.test.ts > $S/v-e7-head.log 2>&1
for f in character-activities.ts clips/body-pose.ts clips/ground.ts; do git show origin/main:packages/engine/src/renderer/$f > packages/engine/src/renderer/$f; done
V_OUT=$S/v-e7-main timeout 800 pnpm exec vitest run packages/engine/test/v-e7-probe.test.ts > $S/v-e7-main.log 2>&1
git checkout -q -- packages/engine/src
echo KONIEC >> $S/v-e7-main.log
