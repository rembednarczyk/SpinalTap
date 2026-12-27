S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/v-nogi3-$1; cp $S/v-nogi3-slad.test.ts $D/packages/engine/test/; cp $S/v-nogi3-wt/packages/engine/test/stance-rig.ts $D/packages/engine/test/v-nogi3-rig.ts; cd $D
V_OUT=$S/v-nogi3-slad-$1.txt VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run packages/engine/test/v-nogi3-slad.test.ts 2>&1 | grep -E "TypeError|failed"
cat $S/v-nogi3-slad-$1.txt
