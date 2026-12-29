S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-e7-w; export VITEST_MAX_WORKERS=2
T="packages/engine/test/v-e7-flip.test.ts"
V_OUT=$S/v-e7-head timeout 400 pnpm exec vitest run $T > $S/v-e7-head4.log 2>&1
for f in character-activities.ts clips/body-pose.ts clips/ground.ts; do git show origin/main:packages/engine/src/renderer/$f > packages/engine/src/renderer/$f; done
V_OUT=$S/v-e7-main timeout 400 pnpm exec vitest run $T > $S/v-e7-main4.log 2>&1
git checkout -q -- packages/engine/src
echo KONIEC >> $S/v-e7-main4.log
timeout 200 pnpm exec vitest run packages/engine/test/v-e7-missing.test.ts > $S/v-e7-missing.log 2>&1
